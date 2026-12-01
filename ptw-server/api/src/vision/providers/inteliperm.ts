/**
 * Adaptador do InteliPerm Visão (`painel-2.x`). Única parte do sistema que conhece este fornecedor:
 * URL, cabeçalho de autenticação, nomes de campo, códigos HTTP e as classes dele. Traduz tudo para o
 * contrato canônico (`canonical.ts`) e o registro de análises (`analyses/`).
 *
 * Regras de segurança: o token só é lido na hora da chamada e nunca é logado nem devolvido; a chamada
 * NÃO segue redirecionamento; a resposta lida é limitada a 1 MiB.
 */
import { SCHEMA_VERSION, EVALUATION_STATES, type EvaluationState, type VisualEvaluation, type VisualResult } from "../canonical.js"
import { analysisOf } from "../analyses/index.js"
import { ProviderError, type AnalyzeInput, type ProviderCapabilities, type VisionProvider } from "../port.js"

export interface IntelipermOptions {
  baseUrl: string
  /** Lê o token agora (arquivo ou variável); nulo = sem credencial. */
  token: () => string | null
  timeoutMs?: number
  fetch?: typeof fetch
}

const MAX_RESPONSE = 1024 * 1024
const KEY = /^[a-z][a-z0-9_]{1,40}$/

/** Corpo da resposta do fornecedor (só o que usamos). */
interface RawEvaluation { id?: unknown; tipo?: unknown; estado?: unknown; classe_visual?: unknown }
interface RawAnalysis { analise_id?: unknown; modelo?: unknown; versao_modelo?: unknown; pedir_nova_foto?: unknown; avaliacoes?: unknown }

async function readLimited(res: Response): Promise<string> {
  if (!res.body) return ""
  const reader = res.body.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.length
    if (size > MAX_RESPONSE) { await reader.cancel(); throw new ProviderError("resposta_invalida", "resposta grande demais") }
    chunks.push(value)
  }
  return Buffer.concat(chunks).toString("utf8")
}

export function translateInteliperm(raw: unknown, analysisKey: string, label: string): VisualResult {
  const def = analysisOf(analysisKey)
  const r = raw as RawAnalysis
  if (!def || typeof r !== "object" || r === null || typeof r.pedir_nova_foto !== "boolean" || !Array.isArray(r.avaliacoes)) {
    throw new ProviderError("resposta_invalida", "formato inesperado")
  }
  const byType = new Map<string, RawEvaluation>()
  for (const e of r.avaliacoes as RawEvaluation[]) if (typeof e?.tipo === "string") byType.set(e.tipo, e)
  const evaluations: VisualEvaluation[] = []
  for (const check of def.checks) {
    const e = byType.get(check.key)
    if (!e) continue
    if (!(EVALUATION_STATES as readonly string[]).includes(e.estado as string)) throw new ProviderError("resposta_invalida", "estado desconhecido")
    const ev: VisualEvaluation = { key: check.key, state: e.estado as EvaluationState, label: check.label }
    if (typeof e.classe_visual === "string" && KEY.test(e.classe_visual)) {
      ev.classKey = e.classe_visual
      ev.classLabel = def.classes[e.classe_visual] ?? `Classe: ${e.classe_visual}`
    }
    evaluations.push(ev)
  }
  if (evaluations.length === 0) throw new ProviderError("resposta_invalida", "nenhuma verificação reconhecida")
  const str = (v: unknown) => (typeof v === "string" && v !== "" ? v.slice(0, 80) : undefined)
  const provider: VisualResult["provider"] = { key: "inteliperm", label }
  const model = str(r.modelo), version = str(r.versao_modelo), analysisId = str(r.analise_id)
  if (model) provider.model = model
  if (version) provider.version = version
  if (analysisId) provider.analysisId = analysisId
  return { schemaVersion: SCHEMA_VERSION, requestNewPhoto: r.pedir_nova_foto, evaluations, provider }
}

export function createInteliperm(opts: IntelipermOptions): VisionProvider {
  const f = opts.fetch ?? fetch
  const timeoutMs = opts.timeoutMs ?? 150_000
  const base = opts.baseUrl.replace(/\/+$/, "")
  const label = "InteliPerm Visão"
  const capabilities: ProviderCapabilities = {
    analyses: ["painel_eletrico"],
    mimes: ["image/jpeg", "image/png", "image/webp"],
    maxBytes: 10 * 1024 * 1024,
    maxMegapixels: 24,
    timeoutMs,
  }

  async function call(path: string, init: RequestInit, signal?: AbortSignal): Promise<unknown> {
    // Aceita o token puro ou o valor do cabeçalho do kit ("Bearer …"), sem duplicar o prefixo.
    const token = opts.token()?.trim().replace(/^bearer\s+/i, "")
    if (!token) throw new ProviderError("desligada", "sem credencial")
    const timeout = AbortSignal.timeout(timeoutMs)
    let res: Response
    try {
      res = await f(`${base}${path}`, {
        ...init,
        headers: { authorization: `Bearer ${token}`, accept: "application/json" },
        redirect: "manual",
        signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      })
    } catch (e) {
      const name = (e as { name?: string }).name
      if (name === "TimeoutError" || name === "AbortError") throw new ProviderError("tempo_esgotado", "sem resposta no prazo")
      throw new ProviderError("indisponivel", "falha de rede")
    }
    if (res.status >= 300 && res.status < 400) { await res.body?.cancel(); throw new ProviderError("indisponivel", "redirecionamento recusado") }
    if (res.status === 401 || res.status === 403) { await res.body?.cancel(); throw new ProviderError("desligada", "credencial recusada") }
    if (res.status === 413 || res.status === 415 || res.status === 422) { await res.body?.cancel(); throw new ProviderError("foto_recusada", `HTTP ${res.status}`) }
    if (!res.ok) { await res.body?.cancel(); throw new ProviderError("indisponivel", `HTTP ${res.status}`) }
    const text = await readLimited(res)
    try { return JSON.parse(text) } catch { throw new ProviderError("resposta_invalida", "JSON inválido") }
  }

  return {
    key: "inteliperm",
    label,
    requiresCredential: true,
    capabilities,
    async analyze({ image, mime, analysisKey, signal }: AnalyzeInput) {
      if (!capabilities.analyses.includes(analysisKey)) throw new ProviderError("foto_recusada", "análise não suportada")
      if (!capabilities.mimes.includes(mime) || image.length > capabilities.maxBytes) throw new ProviderError("foto_recusada", "formato ou tamanho")
      const form = new FormData()
      form.set("foto", new Blob([image as unknown as ArrayBuffer], { type: mime }), "foto")
      const raw = await call("/v2/analises", { method: "POST", body: form }, signal)
      return { result: translateInteliperm(raw, analysisKey, label), raw }
    },
    async ready(signal) {
      const raw = (await call("/v2/readyz", { method: "GET" }, signal)) as { situacao?: unknown; modelo?: unknown; versao_modelo?: unknown }
      if (raw?.situacao !== "pronto") throw new ProviderError("indisponivel", "não está pronto")
      return {
        ...(typeof raw.modelo === "string" ? { model: raw.modelo.slice(0, 80) } : {}),
        ...(typeof raw.versao_modelo === "string" ? { version: raw.versao_modelo.slice(0, 80) } : {}),
      }
    },
  }
}

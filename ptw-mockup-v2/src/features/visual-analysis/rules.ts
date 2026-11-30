/**
 * Regras puras do módulo: o que cada estado significa na tela e o que falta num item. Espelha
 * `ptw.visual_missing` / `ptw.visual_blocker` do banco (a regra que vale é a do banco: PTW16).
 */
import type { Analysis, CheckPolicy, Decision, Evaluation, FailureCode, Review, VisualItem } from "./types"
import type { StatusTone } from "@/lib/tone"

export const MIN_SKIP = 10
export const MIN_DISMISS = 5
export const MIN_KEEP = 10
export const KEEP_KEY = "nova_foto"

/** Ponto sem política vale `confirm` (como no banco). */
export const policyOf = (item: Pick<VisualItem, "policy">, key: string): CheckPolicy => item.policy[key] ?? "confirm"
export const reviewOf = (a: Analysis | undefined, key: string): Review | undefined => a?.reviews.find((r) => r.evaluationKey === key)

export type Verdict =
  | { kind: "conferir" }
  | { kind: "observacao" }
  | { kind: "confirmado"; blocks: boolean }
  | { kind: "descartado" }
  | { kind: "sem_alerta" | "nao_se_aplica" | "nao_verificavel" | "informativo" }

/** O que a tela diz de uma verificação, dado o estado do provedor, a política do item e a decisão da pessoa. */
export function verdictOf(e: Evaluation, policy: CheckPolicy, review: Review | undefined): Verdict {
  if (e.state !== "conferir") return { kind: e.state }
  if (policy === "info") return { kind: "observacao" }
  if (!review) return { kind: "conferir" }
  return review.decision === "confirmado" ? { kind: "confirmado", blocks: policy === "block" } : { kind: "descartado" }
}

export const WORD: Record<Verdict["kind"], string> = {
  conferir: "Conferir", observacao: "Observação", confirmado: "Confirmado", descartado: "Não procede",
  sem_alerta: "Sem alerta visual", nao_se_aplica: "Não se aplica", nao_verificavel: "Não verificável", informativo: "Observação",
}
export const TONE: Record<Verdict["kind"], StatusTone> = {
  conferir: "attention", observacao: "neutral", confirmado: "attention", descartado: "neutral",
  sem_alerta: "neutral", nao_se_aplica: "neutral", nao_verificavel: "pending", informativo: "neutral",
}
/** Texto da folha impressa: sem depender de cor. */
export const PRINT_WORD = (v: Verdict): string =>
  v.kind === "confirmado" ? (v.blocks ? "CONFIRMADO · IMPEDE A ETAPA" : "CONFIRMADO") : v.kind === "descartado" ? "NÃO PROCEDE" : WORD[v.kind].toUpperCase()

export const FAILURE_TEXT: Record<FailureCode, string> = {
  indisponivel: "O serviço de análise está indisponível.",
  tempo_esgotado: "A análise não respondeu.",
  foto_recusada: "A foto não pôde ser analisada (formato ou tamanho).",
  desligada: "A análise automática não está disponível agora.",
  limite_de_uso: "O limite de análises foi atingido.",
  resposta_invalida: "A análise respondeu algo que não foi possível ler.",
  interrompida: "A análise foi interrompida.",
}
/** Vale tentar de novo com a mesma foto? (Foto recusada pede outra foto; credencial/desligada não melhora.) */
export const canRetry = (code: FailureCode | undefined): boolean => code === "indisponivel" || code === "tempo_esgotado" || code === "resposta_invalida" || code === "interrompida"

export type PhotoState = "sem_analise" | "analisando" | "falhou" | "refazer" | "pronta"
export function photoState(a: Analysis | undefined): PhotoState {
  if (!a) return "sem_analise"
  if (a.status === "pendente") return "analisando"
  if (a.status === "falhou") return "falhou"
  return a.result?.requestNewPhoto && !reviewOf(a, KEEP_KEY) ? "refazer" : "pronta"
}

/** Verificações desta análise que pedem decisão e ainda não têm (na ordem do resultado). */
export function awaiting(a: Analysis | undefined, item: Pick<VisualItem, "policy">): Evaluation[] {
  if (!a?.result) return []
  return a.result.evaluations.filter((e) => e.state === "conferir" && policyOf(item, e.key) !== "info" && !reviewOf(a, e.key))
}
/** Pontos de política `block` que uma pessoa confirmou. */
export function blocking(a: Analysis | undefined, item: Pick<VisualItem, "policy">): Evaluation[] {
  if (!a?.result) return []
  return a.result.evaluations.filter((e) => e.state === "conferir" && policyOf(item, e.key) === "block" && reviewOf(a, e.key)?.decision === "confirmado")
}

export interface Summary { toConfirm: number; observations: number; clear: number; unverifiable: number; confirmed: number; dismissed: number }
export function summarize(a: Analysis | undefined, item: Pick<VisualItem, "policy">): Summary {
  const s: Summary = { toConfirm: 0, observations: 0, clear: 0, unverifiable: 0, confirmed: 0, dismissed: 0 }
  for (const e of a?.result?.evaluations ?? []) {
    const v = verdictOf(e, policyOf(item, e.key), reviewOf(a, e.key))
    if (v.kind === "conferir") s.toConfirm++
    else if (v.kind === "observacao" || v.kind === "informativo") s.observations++
    else if (v.kind === "confirmado") s.confirmed++
    else if (v.kind === "descartado") s.dismissed++
    else if (v.kind === "nao_verificavel") s.unverifiable++
    else s.clear++
  }
  return s
}

export const skipValid = (item: Pick<VisualItem, "allowSkip">, answer: { skip?: { reason: string } } | undefined): boolean =>
  item.allowSkip && (answer?.skip?.reason.trim().length ?? 0) >= MIN_SKIP

/** O que falta no item (nulo = completo); espelho de `ptw.visual_missing`. */
export function missingOf(item: VisualItem, files: string[], analyses: Map<string, Analysis>, skip?: { reason: string }): string | null {
  if (skipValid(item, { skip })) return null
  if (files.length === 0) return item.required ? item.label : null
  const need = Math.max(1, item.min)
  let usable = 0
  for (const f of files) {
    const a = analyses.get(f)
    const st = photoState(a)
    if (st === "sem_analise" || st === "analisando") return `${item.label}: aguardando a análise da foto`
    if (st === "falhou") return `${item.label}: a análise falhou (tentar de novo ou seguir sem análise)`
    if (st === "refazer") continue
    const wait = awaiting(a, item)[0]
    if (wait) return `Falta conferir: ${wait.label}`
    usable++
  }
  return usable < need ? `${item.label}: tirar nova foto` : null
}

/** Redução para a cópia de análise: lado maior até `max`, nunca amplia. */
export function fitSize(w: number, h: number, max: number): { width: number; height: number } {
  const k = Math.min(1, max / Math.max(w, h))
  return { width: Math.max(1, Math.round(w * k)), height: Math.max(1, Math.round(h * k)) }
}

export const decisionWord = (d: Decision): string => (d === "confirmado" ? "Confirmado" : "Não procede")

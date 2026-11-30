/**
 * Orquestra a análise (SPEC 020 §5.7/§5.10): fila em processo, tempo limite, UMA nova tentativa para
 * erro transitório, disjuntor, gravação do resultado canônico e varredura do que ficou pendente.
 * Só fala com o provedor pela porta (`VisionProvider`) e com o banco como sistema (`auth: sistema`).
 */
import type { Db, Ctx } from "../db.js"
import { isVisualResult, type FailureCode } from "./canonical.js"
import { Breaker } from "./breaker.js"
import { ProviderError, type VisionProvider } from "./port.js"

export interface VisionLogger {
  info(obj: object, msg?: string): void
  warn(obj: object, msg?: string): void
}

export interface VisionServiceOptions {
  provider: VisionProvider | null
  db: Db
  unit: () => Promise<string>
  /** Lê o conteúdo de um blob pela chave do objeto (S3). */
  readBlob: (objectKey: string) => Promise<Uint8Array>
  log: VisionLogger
  /** Espera antes da nova tentativa (padrão 2 s). */
  retryDelayMs?: number
  /** Pendente há mais que isto vira "interrompida" (padrão 5 min). */
  staleMs?: number
  concurrency?: number
  breaker?: Breaker
  hasToken?: () => boolean
}

const systemCtx = (unitId: string): Ctx => ({ unitId, personId: null, auth: "sistema", client: "api", requestId: null })
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

export class VisionService {
  private readonly provider: VisionProvider | null
  private readonly breaker: Breaker
  private queue: (() => Promise<void>)[] = []
  private running = 0
  private readonly inflight = new Set<string>()
  private ready: { model?: string; version?: string } | null = null
  private closed = false

  constructor(private readonly o: VisionServiceOptions) {
    this.provider = o.provider
    this.breaker = o.breaker ?? new Breaker()
  }

  /** Há provedor configurado neste servidor? (O app só vê isto por `GET /visual-analysis/catalog`.) */
  get configured(): boolean { return this.provider !== null }
  get info(): { key: string; label: string; capabilities: VisionProvider["capabilities"] } | null {
    return this.provider ? { key: this.provider.key, label: this.provider.label, capabilities: this.provider.capabilities } : null
  }
  get credential(): "configured" | "missing" | "none" {
    if (!this.provider) return "none"
    return !this.provider.requiresCredential || (this.o.hasToken?.() ?? true) ? "configured" : "missing"
  }
  get lastReady(): { model?: string; version?: string } | null { return this.ready }

  /** Teste de conexão (não passa pelo disjuntor nem conta como falha dele). */
  async test(): Promise<{ ok: boolean; model?: string; version?: string }> {
    if (!this.provider) return { ok: false }
    try {
      const r = await this.provider.ready(AbortSignal.timeout(15_000))
      this.ready = r
      return { ok: true, ...r }
    } catch (err) {
      this.o.log.warn({ code: err instanceof ProviderError ? err.code : "erro", detail: err instanceof ProviderError ? err.detail : "" }, "teste da análise visual falhou")
      return { ok: false }
    }
  }

  /** Enfileira (sem esperar). O resultado é gravado no banco; quem pediu consulta por polling. */
  start(analysisId: string): void {
    if (this.closed || this.inflight.has(analysisId)) return
    this.inflight.add(analysisId)
    this.queue.push(async () => {
      try { await this.run(analysisId) } catch (err) { this.o.log.warn({ err, analysisId }, "análise visual: erro ao processar") } finally { this.inflight.delete(analysisId) }
    })
    this.pump()
  }

  private pump(): void {
    const max = this.o.concurrency ?? 3
    while (this.running < max && this.queue.length > 0) {
      const job = this.queue.shift()!
      this.running++
      void job().finally(() => { this.running--; this.pump() })
    }
  }

  /** Espera a fila esvaziar (testes e desligamento). */
  async idle(): Promise<void> {
    while (this.running > 0 || this.queue.length > 0) await sleep(10)
  }
  async close(): Promise<void> { this.closed = true; this.queue = []; await this.idle() }

  private async fail(unitId: string, id: string, code: FailureCode, detail: string): Promise<void> {
    this.o.log.info({ analysisId: id, code, detail }, "análise visual falhou")
    await this.o.db.withContext(systemCtx(unitId), (tx) =>
      tx`update ptw.visual_analysis set status = 'falhou', error_code = ${code} where unit_id = ${unitId}::uuid and id = ${id}::uuid and status = 'pendente'`)
  }

  async run(id: string): Promise<void> {
    const unitId = await this.o.unit()
    const rows = await this.o.db.withContext(systemCtx(unitId), (tx) => tx<{ analysis_key: string; object_key: string; mime: string; size: string }[]>`
      select v.analysis_key, b.object_key, b.mime, b.size from ptw.visual_analysis v
        join ptw.blob b on b.unit_id = v.unit_id and b.sha256 = v.sent_sha256
       where v.unit_id = ${unitId}::uuid and v.id = ${id}::uuid and v.status = 'pendente'`)
    const row = rows[0]
    if (!row) return
    const provider = this.provider
    if (!provider) return this.fail(unitId, id, "desligada", "sem provedor")
    const caps = provider.capabilities
    if (!caps.mimes.includes(row.mime) || Number(row.size) > caps.maxBytes) return this.fail(unitId, id, "foto_recusada", `${row.mime} ${row.size}`)
    if (!this.breaker.allow()) return this.fail(unitId, id, "indisponivel", "disjuntor aberto")
    let image: Uint8Array
    try { image = await this.o.readBlob(row.object_key) } catch (err) { return this.fail(unitId, id, "indisponivel", `armazenamento: ${(err as Error).message}`) }

    let outcome: Awaited<ReturnType<VisionProvider["analyze"]>> | null = null
    let failure: ProviderError | null = null
    for (let attempt = 0; attempt < 2 && !outcome; attempt++) {
      try {
        outcome = await provider.analyze({ image, mime: row.mime, analysisKey: row.analysis_key })
        if (!isVisualResult(outcome.result)) throw new ProviderError("resposta_invalida", "fora do contrato canônico")
        failure = null
      } catch (err) {
        outcome = null
        failure = err instanceof ProviderError ? err : new ProviderError("indisponivel", "erro inesperado do adaptador")
        if (!failure.transient || attempt === 1) break
        await sleep(this.o.retryDelayMs ?? 2000)
      }
    }
    if (!outcome || failure) {
      // Só falha do lado do provedor conta para o disjuntor (foto recusada e credencial não).
      if (failure && (failure.transient || failure.code === "resposta_invalida")) this.breaker.failure()
      return this.fail(unitId, id, failure?.code ?? "indisponivel", failure?.detail ?? "")
    }
    this.breaker.success()
    const r = outcome.result
    await this.o.db.withContext(systemCtx(unitId), (tx) => tx`
      update ptw.visual_analysis set status = 'concluida', result = ${JSON.stringify(r)}::jsonb, raw = ${JSON.stringify(outcome.raw ?? null)}::jsonb,
             provider_key = ${r.provider.key}, provider_analysis_id = ${r.provider.analysisId ?? null}, provider_model = ${r.provider.model ?? null},
             provider_version = ${r.provider.version ?? null}
       where unit_id = ${unitId}::uuid and id = ${id}::uuid and status = 'pendente'`)
  }

  /** Marca como interrompida a análise pendente há tempo demais (API reiniciada no meio). */
  async sweep(): Promise<number> {
    const unitId = await this.o.unit()
    const stale = Math.ceil((this.o.staleMs ?? 300_000) / 1000)
    const live = [...this.inflight]
    const rows = await this.o.db.withContext(systemCtx(unitId), (tx) => tx<{ id: string }[]>`
      update ptw.visual_analysis set status = 'falhou', error_code = 'interrompida'
       where unit_id = ${unitId}::uuid and status = 'pendente' and requested_at < now() - make_interval(secs => ${stale})
         and id <> all(${live}::uuid[])
      returning id`)
    return rows.length
  }
}

/** As chamadas do módulo ao servidor, no contrato canônico. Nada aqui conhece o fornecedor. */
import type { Analysis, Catalog, Decision, IntegrationStatus, Outcome, Transport, TransportResult } from "./types"

const wrap = <T,>(r: TransportResult<T>): Outcome<T> =>
  r.ok ? { ok: true, data: r.data } : { ok: false, code: r.error.code, message: r.error.message, down: r.down }

const uuid = (): string => globalThis.crypto.randomUUID()

export function createClient(t: Transport) {
  return {
    catalog: async () => wrap(await t.request<Catalog>({ method: "GET", path: "/visual-analysis/catalog" })),
    list: async (permitId: string) => wrap(await t.request<Analysis[]>({ method: "GET", path: `/permits/${permitId}/visual-analyses` })),
    request: async (permitId: string, input: { itemId: string; attachmentId: string; copySha256?: string }, key = uuid()) =>
      wrap(await t.request<Analysis>({ method: "POST", path: `/permits/${permitId}/visual-analyses`, body: input, key })),
    review: async (analysisId: string, evaluationKey: string, decision: Decision, note?: string) =>
      wrap(await t.request<Analysis>({ method: "POST", path: `/visual-analyses/${analysisId}/reviews`, body: { evaluationKey, decision, ...(note?.trim() ? { note: note.trim() } : {}) }, key: uuid() })),
    integration: async () => wrap(await t.request<IntegrationStatus>({ method: "GET", path: "/integrations/visao" })),
    setIntegration: async (enabled: boolean) => wrap(await t.request<IntegrationStatus>({ method: "PUT", path: "/integrations/visao", body: { enabled } })),
    testIntegration: async () => wrap(await t.request<IntegrationStatus>({ method: "POST", path: "/integrations/visao/test" })),
    /** Cópia reduzida para análise: `HEAD` e, se não existe, `PUT` do blob (a chave é o SHA-256 do conteúdo). */
    putBlob: async (sha256: string, file: Blob): Promise<Outcome<null>> => {
      const has = await t.request<void>({ method: "HEAD", path: `/blobs/${sha256}`, as: "none" })
      if (has.ok) return { ok: true, data: null }
      const up = await t.request<unknown>({ method: "PUT", path: `/blobs/${sha256}`, file })
      return up.ok ? { ok: true, data: null } : wrap(up as TransportResult<null>)
    },
  }
}
export type VisualClient = ReturnType<typeof createClient>

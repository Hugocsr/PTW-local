/**
 * Verificação visual (SPEC 020). As rotas só falam o contrato canônico: nada do provedor chega aqui.
 * O pedido grava `pendente` e responde na hora; `VisionService` processa e grava o resultado.
 */
import { randomUUID } from "node:crypto"
import { defineRoutes } from "../app.js"
import { withCtx, type Tx } from "../db.js"
import { ApiError, pta } from "../errors/apiError.js"
import { idempotent } from "../http/idempotency.js"
import { getAnalysis, latestOfPermit } from "../repo/visual.js"
import { ANALYSES } from "../vision/analyses/index.js"

const MAX_PHOTOS = 5
const LIMITS = { imageMaxSide: 2048, imageQuality: 0.85, maxAttempts: 3 }
const OFF = () => new ApiError(422, "PTW35", "A análise automática não está disponível agora")

async function unitEnabled(tx: Tx): Promise<boolean> {
  const r = await tx<{ ok: boolean }[]>`select ptw.integration_enabled(ptw.current_unit(), 'visao') as ok`
  return r[0]?.ok === true
}

export default defineRoutes((api) => {
  const { state } = api
  const vision = () => state.vision

  api.op("getVisualCatalog", async (req) => {
    const enabled = await withCtx(req, unitEnabled)
    const info = vision().info
    const mimes = info ? [...info.capabilities.mimes] : ["image/jpeg"]
    return {
      available: info !== null && enabled,
      provider: info ? { key: info.key, label: info.label } : null,
      unitEnabled: enabled,
      limits: { maxPhotosPerItem: MAX_PHOTOS, ...LIMITS, maxBytes: info?.capabilities.maxBytes ?? 10 * 1024 * 1024, mimes },
      analyses: Object.values(ANALYSES)
        .filter((a) => info === null || info.capabilities.analyses.includes(a.key))
        .map((a) => ({ key: a.key, label: a.label, checks: a.checks.map((c) => ({ ...c })) })),
    }
  })

  api.op("listVisualAnalyses", (req) => withCtx(req, async (tx) => {
    const exists = await tx`select 1 from ptw.permit where unit_id = ptw.current_unit() and id = ${req.params.id}::uuid
                             and not (number is null and author_id is distinct from ptw.current_person())`
    if (exists.length === 0) throw pta.notFound()
    return latestOfPermit(tx, req.params.id)
  }))

  api.op("getVisualAnalysis", async (req) => {
    const a = await withCtx(req, (tx) => getAnalysis(tx, req.params.id))
    if (!a) throw pta.notFound()
    return a
  })

  api.op("createVisualAnalysis", async (req, reply) => {
    if (!vision().configured) throw OFF()
    const b = req.body
    const id = randomUUID()
    const out = await idempotent(req, reply, async (tx) => {
      await tx`insert into ptw.visual_analysis (unit_id, id, permit_id, item_id, attachment_id, sent_sha256, analysis_key)
        values (ptw.current_unit(), ${id}::uuid, ${req.params.id}::uuid, ${b.itemId}, ${b.attachmentId}::uuid,
                coalesce(decode(${b.copySha256 ?? null}, 'hex'), (select a.sha256 from ptw.attachment a where a.unit_id = ptw.current_unit() and a.id = ${b.attachmentId}::uuid)),
                ${await analysisKeyOf(tx, req.params.id, b.itemId)})`
      return (await getAnalysis(tx, id))!
    }, { status: 202 })
    // Depois do commit. Numa repetição da mesma chave o id é o original e `run` ignora o que já terminou.
    vision().start(out.id)
    return out
  }, { deniedAction: "anexo.analise.solicitada" })

  api.op("reviewVisualAnalysis", (req, reply) => idempotent(req, reply, async (tx) => {
    const b = req.body
    const own = await tx<{ permit_id: string }[]>`select permit_id from ptw.visual_analysis where unit_id = ptw.current_unit() and id = ${req.params.id}::uuid`
    if (!own[0]) throw pta.notFound()
    await tx`insert into ptw.visual_review (unit_id, permit_id, analysis_id, evaluation_key, decision, note, reviewed_by)
      values (ptw.current_unit(), ${own[0].permit_id}::uuid, ${req.params.id}::uuid, ${b.evaluationKey}, ${b.decision}::ptw.visual_decision, ${b.note ?? null}, ptw.current_person())`
    return (await getAnalysis(tx, req.params.id))!
  }, { status: 201 }), { deniedAction: "anexo.analise.conferida" })

  // ---------- Integrações da unidade ----------
  async function status(tx: Tx) {
    const rows = await tx<{ enabled: boolean; last_test_at: Date | null; last_test_ok: boolean | null; usage: string }[]>`
      select coalesce(i.enabled, false) as enabled, i.last_test_at, i.last_test_ok,
             (select count(*) from ptw.visual_analysis v where v.unit_id = ptw.current_unit() and v.requested_at >= date_trunc('month', now())) as usage
        from (select 1) x left join ptw.unit_integration i on i.unit_id = ptw.current_unit() and i.key = 'visao'`
    const r = rows[0]!
    const info = vision().info
    const credential = vision().credential
    const situation = !r.enabled ? "desabilitada" as const
      : !info ? "sem_provedor" as const
      : credential === "missing" ? "sem_credencial" as const
      : r.last_test_ok === false ? "sem_resposta" as const : "ativa" as const
    const ready = vision().lastReady
    return {
      key: "visao" as const,
      label: "Verificação visual por foto",
      provider: info ? { key: info.key, label: info.label } : null,
      situation, enabled: r.enabled, credential,
      ...(r.last_test_at ? { lastTestAt: r.last_test_at.toISOString() } : {}),
      ...(r.last_test_ok !== null ? { lastTestOk: r.last_test_ok } : {}),
      usageMonth: Number(r.usage),
      ...(ready?.model ? { model: ready.model } : {}), ...(ready?.version ? { version: ready.version } : {}),
    }
  }

  api.op("getIntegration", (req) => withCtx(req, status))
  api.op("updateIntegration", (req) => withCtx(req, async (tx) => {
    await tx`insert into ptw.unit_integration (unit_id, key, enabled) values (ptw.current_unit(), 'visao', ${req.body.enabled})
             on conflict (unit_id, key) do update set enabled = excluded.enabled`
    return status(tx)
  }), { deniedAction: "config.integracao.alterada" })
  api.op("testIntegration", async (req) => {
    const r = await vision().test()
    return withCtx(req, async (tx) => {
      await tx`insert into ptw.unit_integration (unit_id, key, enabled, last_test_at, last_test_ok) values (ptw.current_unit(), 'visao', false, now(), ${r.ok})
               on conflict (unit_id, key) do update set last_test_at = now(), last_test_ok = ${r.ok}`
      return status(tx)
    })
  }, { deniedAction: "config.integracao.testada" })
})

/** A chave de análise vem do item do formulário (congelado ou da versão); sem item visual, recusa. */
async function analysisKeyOf(tx: Tx, permitId: string, itemId: string): Promise<string> {
  const r = await tx<{ k: string | null }[]>`
    select f.item ->> 'analysis' as k from ptw.form_items(ptw.permit_form(ptw.current_unit(), ${permitId}::uuid)) f
     where f.item ->> 'id' = ${itemId} and f.item ->> 'kind' = 'verificacao_visual' limit 1`
  const key = r[0]?.k
  if (!key) throw new ApiError(422, "PTW35", "Este item da PT não é uma verificação visual")
  return key
}

/** Leitura das análises visuais (SPEC 020). O resultado já é o canônico; o bruto do provedor nunca sai. */
import type { Schemas } from "../contract/types.js"
import type { Tx } from "../db.js"

export type VisualAnalysisView = Schemas["VisualAnalysis"]

/** Rascunho de outra pessoa não aparece (mesma regra do anexo). */
const fields = (tx: Tx, where: ReturnType<Tx>) => tx<{ item: VisualAnalysisView }[]>`
  select jsonb_strip_nulls(jsonb_build_object(
    'id', v.id, 'permitId', v.permit_id, 'itemId', v.item_id, 'attachmentId', v.attachment_id, 'analysisKey', v.analysis_key,
    'status', v.status, 'error', v.error_code, 'requestedAt', v.requested_at, 'finishedAt', v.finished_at, 'result', v.result,
    'attempt', (select count(*) from ptw.visual_analysis o where o.unit_id = v.unit_id and o.attachment_id = v.attachment_id
                  and (o.requested_at, o.id) <= (v.requested_at, v.id)),
    'reviews', coalesce((select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('evaluationKey', r.evaluation_key, 'decision', r.decision,
                  'note', r.note, 'reviewedBy', r.reviewed_by, 'reviewedAt', r.reviewed_at)) order by r.evaluation_key)
                  from (select distinct on (rr.evaluation_key) rr.* from ptw.visual_review rr
                         where rr.unit_id = v.unit_id and rr.analysis_id = v.id order by rr.evaluation_key, rr.id desc) r), '[]'::jsonb))) as item
    from ptw.visual_analysis v
   where v.unit_id = ptw.current_unit() and ${where}
     and not exists (select 1 from ptw.permit p where p.unit_id = v.unit_id and p.id = v.permit_id
                      and p.number is null and p.author_id is distinct from ptw.current_person())`

export async function getAnalysis(tx: Tx, id: string): Promise<VisualAnalysisView | null> {
  const rows = await fields(tx, tx`v.id = ${id}::uuid`)
  return rows[0]?.item ?? null
}

/** A mais recente de cada foto da PT. */
export async function latestOfPermit(tx: Tx, permitId: string): Promise<VisualAnalysisView[]> {
  const rows = await fields(tx, tx`v.permit_id = ${permitId}::uuid
    and (v.requested_at, v.id) = (select o.requested_at, o.id from ptw.visual_analysis o
                                   where o.unit_id = v.unit_id and o.attachment_id = v.attachment_id order by o.requested_at desc, o.id desc limit 1)`)
  return rows.map((r) => r.item).sort((a, b) => a.requestedAt.localeCompare(b.requestedAt))
}

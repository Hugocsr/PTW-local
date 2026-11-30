/** A verificação visual na folha impressa: tabela por foto, preto sobre branco, sem depender de cor. */
import { useClient, useHostFiles, usePersonName } from "./host"
import { PRINT_WORD, awaiting, photoState, policyOf, reviewOf, skipValid, verdictOf } from "./rules"
import { useAnalyses, useCatalog } from "./store"
import type { VisualAnswer, VisualItem } from "./types"

export function VisualSheetBlock({ item, answer }: { item: VisualItem; answer: VisualAnswer | undefined }) {
  const { client } = useClient()
  const host = useHostFiles()
  const who = usePersonName()
  const catalog = useCatalog(client)
  const { byAttachment, loaded } = useAnalyses(client, host?.permitId ?? null)
  const files = answer?.files ?? []
  if (files.length === 0) return <span className="sheet-sub">Verificação visual do painel: fotografar no sistema</span>
  const checks = new Map((catalog?.analyses.find((a) => a.key === item.analysis)?.checks ?? []).map((c) => [c.key, c.label]))
  return (
    <span className="flex flex-col gap-2">
      {answer?.skip && skipValid(item, answer) && <span className="sheet-sub">Inspeção sem análise automática: {answer.skip.reason}</span>}
      {files.map((id, i) => {
        const a = byAttachment.get(id)
        const state = photoState(a)
        return (
          <span key={id} className="flex flex-col gap-1">
            <span className="sheet-label">Foto {i + 1} · {state === "pronta" || state === "refazer" ? `${awaiting(a, item).length} ponto(s) sem conferência` : state === "falhou" ? "análise não concluída" : loaded ? "sem análise" : "carregando"}</span>
            {a?.result && (
              <table className="sheet-table">
                <thead><tr><th>Verificação</th><th>Resultado automático</th><th>Conferência</th></tr></thead>
                <tbody>
                  {a.result.evaluations.map((e) => {
                    const r = reviewOf(a, e.key)
                    const v = verdictOf(e, policyOf(item, e.key), r)
                    return (
                      <tr key={e.key}>
                        <td>{checks.get(e.key) ?? e.label}</td>
                        <td>{e.state === "conferir" ? "CONFERIR" : e.state.replace(/_/g, " ").toUpperCase()}</td>
                        <td>{r ? `${PRINT_WORD(v)} · ${who(r.reviewedBy)}${r.note ? ` · ${r.note}` : ""}` : v.kind === "conferir" ? "PENDENTE" : "—"}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
            {a?.result && <span className="sheet-sub">Análise automática: {[a.result.provider.label, a.result.provider.version, a.result.provider.analysisId].filter(Boolean).join(" · ")}. Apoio à conferência; não substitui a inspeção de quem assina.</span>}
          </span>
        )
      })}
    </span>
  )
}

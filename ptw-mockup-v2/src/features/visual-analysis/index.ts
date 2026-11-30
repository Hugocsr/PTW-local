/**
 * Verificação visual por foto (SPEC 020): o ÚNICO ponto de entrada do módulo. O resto do app importa
 * só daqui (regra do ESLint). O módulo só conhece o contrato canônico do servidor; o provedor que
 * analisa as imagens se troca no servidor, sem mudar nada aqui.
 *
 * Pontos de contato do app (os únicos): o tipo de item no editor de modelos, o Formulário (preencher,
 * ler), a folha impressa, a rota Configuração › Integrações e os rótulos da Auditoria.
 */
import { ScanEyeIcon } from "lucide-react"
import { useClient } from "./host"
import { useCatalog } from "./store"
import type { VisualItem } from "./types"

export { VisualItemField, VisualAnswerView } from "./VisualItemField"
export { VisualItemEditor, visualSummary } from "./VisualItemEditor"
export { VisualSheetBlock } from "./VisualSheetBlock"
export { IntegrationsPage } from "./IntegrationsPage"
export type { VisualItem, VisualAnswer } from "./types"

/** Como o tipo aparece na paleta do editor. */
export const VISUAL_KIND = { title: "Verificação visual de painel", icon: ScanEyeIcon } as const

export const newVisualItem = (id: string): VisualItem => ({
  id, kind: "verificacao_visual", label: "Verificação visual do painel", required: true,
  analysis: "painel_eletrico", min: 1, max: 3, policy: {}, allowSkip: true,
})

/** O servidor oferece alguma análise? (Sem isso o editor desabilita o tipo de item.) */
export function useVisualOffered(): boolean {
  const { client } = useClient()
  const c = useCatalog(client)
  return c === undefined ? true : c !== null && c.provider !== null
}

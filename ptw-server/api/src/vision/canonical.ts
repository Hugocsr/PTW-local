/**
 * Contrato CANÔNICO da verificação visual (SPEC 020 §5.10). É a única forma que o banco grava, o app
 * recebe e a folha imprime. Nada do fornecedor (nome de campo, classe, pontuação) passa daqui.
 * Evolução: acrescentar campo é compatível; mudar significado sobe `schemaVersion`.
 */
export const SCHEMA_VERSION = 1

export const EVALUATION_STATES = ["conferir", "sem_alerta", "nao_se_aplica", "nao_verificavel", "informativo"] as const
export type EvaluationState = (typeof EVALUATION_STATES)[number]

/** Código canônico de falha: é o que o app recebe (nunca o detalhe técnico do fornecedor). */
export const FAILURE_CODES = ["indisponivel", "foto_recusada", "tempo_esgotado", "limite_de_uso", "desligada", "resposta_invalida", "interrompida"] as const
export type FailureCode = (typeof FAILURE_CODES)[number]

export interface VisualEvaluation {
  /** Chave da verificação no registro da análise (ex.: `componentes_expostos`). */
  key: string
  state: EvaluationState
  /** Rótulo em português, do registro (nunca do fornecedor). */
  label: string
  classKey?: string
  classLabel?: string
}

export interface VisualProviderInfo {
  key: string
  /** Nome para exibir ("InteliPerm Visão"). */
  label: string
  model?: string
  version?: string
  analysisId?: string
}

export interface VisualResult {
  schemaVersion: number
  requestNewPhoto: boolean
  evaluations: VisualEvaluation[]
  provider: VisualProviderInfo
}

const KEY = /^[a-z][a-z0-9_]{1,40}$/

/** Confere um resultado canônico (o que o adaptador devolve e o que lemos do banco). */
export function isVisualResult(v: unknown): v is VisualResult {
  if (typeof v !== "object" || v === null) return false
  const r = v as Record<string, unknown>
  if (r.schemaVersion !== SCHEMA_VERSION || typeof r.requestNewPhoto !== "boolean" || !Array.isArray(r.evaluations)) return false
  const p = r.provider as Record<string, unknown> | undefined
  if (!p || typeof p.key !== "string" || typeof p.label !== "string") return false
  const seen = new Set<string>()
  for (const e of r.evaluations as Record<string, unknown>[]) {
    if (typeof e.key !== "string" || !KEY.test(e.key) || seen.has(e.key)) return false
    seen.add(e.key)
    if (!(EVALUATION_STATES as readonly string[]).includes(e.state as string) || typeof e.label !== "string" || e.label === "") return false
  }
  return true
}

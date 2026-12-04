/**
 * Etapa 1 · Escopo of a PT being requested: what still stops it, in the order of the form. The wizard
 * opens the next stage only when this list is empty, so what Enviar would refuse later (PTW04 at least
 * one asset, PTW31 the window limit, PTW10 equipment held by another open PT, PTW08 the team) is said
 * while the scope is filled in.
 */
import { PLACE_LOST } from "./locationPicker.ts"
import { windowLimitDenied } from "./windowLimit.ts"

export type ScopeField = "modelo" | "servico" | "local" | "ativos" | "janela" | "equipe"
/** `missing`: not filled in yet (said in the side card); `problem`: something filled in that is wrong (said under the field). */
export interface ScopeProblem { field: ScopeField; text: string; kind: "missing" | "problem" }

export interface ScopeInput {
  templateId: string
  scope: string
  locationId: string
  /** The chosen place no longer has active assets the model accepts (SPEC 017). */
  placeLost: boolean
  assetIds: string[]
  /** Instants with offset; "" when not filled. */
  windowStart: string
  windowEnd: string
  /** The model version's limit in hours (null or undefined: none). */
  maxWindowHours: number | null | undefined
  /** First team member who no longer qualifies, as a sentence ("" when none; SPEC 015). */
  teamProblem: string
  /** One sentence per chosen asset another open PT holds (PTW10). */
  held: string[]
  /** The requester may not request at this place (PTW08 at Enviar), as a sentence ("" when allowed). */
  requesterProblem?: string
}

/** The window itself: both ends filled and the end after the start ("" when fine). */
export function windowProblem(start: string, end: string): string {
  if (!start || !end || Number.isNaN(Date.parse(start)) || Number.isNaN(Date.parse(end))) return "Informe o início e o fim da janela."
  return Date.parse(end) <= Date.parse(start) ? "O fim da janela precisa ser depois do início." : ""
}

/** Every problem of the scope, in the order of the form; empty when the scope is complete. */
export function scopeProblems(s: ScopeInput): ScopeProblem[] {
  const out: ScopeProblem[] = []
  const missing = (field: ScopeField, text: string) => out.push({ field, text, kind: "missing" })
  const problem = (field: ScopeField, text: string) => out.push({ field, text, kind: "problem" })
  if (!s.templateId) missing("modelo", "Escolha o modelo.")
  if (!s.scope.trim()) missing("servico", "Descreva o serviço.")
  if (!s.locationId) missing("local", "Escolha o local.")
  else if (s.placeLost) problem("local", PLACE_LOST)
  else if (s.requesterProblem) problem("local", s.requesterProblem)
  if (s.locationId && s.assetIds.length === 0) missing("ativos", "Escolha ao menos um ativo.")
  for (const h of new Set(s.held)) problem("ativos", h)
  const win = windowProblem(s.windowStart, s.windowEnd)
  if (win) problem("janela", win)
  else {
    const limit = windowLimitDenied({ maxWindowHours: s.maxWindowHours ?? null }, s.windowStart, s.windowEnd)
    if (limit) problem("janela", `${limit.message}.`)
  }
  if (s.teamProblem) problem("equipe", s.teamProblem)
  return out
}

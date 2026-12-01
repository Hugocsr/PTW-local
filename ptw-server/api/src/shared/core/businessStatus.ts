// @ts-nocheck — cópia de ptw-mockup-v2/src/core/businessStatus.ts; não edite (node scripts/sync-shared.mjs)
/**
 * Status da PT (SPEC 025): the client's own names for where a permit is in its process ("Aguardando
 * EHS", "Bloqueio executado"), tied to the stages of each model version. A LABEL, derived when read
 * from the stage rail: nothing is stored on the permit and no rule, transition, release or lock reads
 * it. The internal state (`permitState`) and "Trabalho liberado" (`workRelease`) stay the only truth.
 * Pure.
 */
import type { Stage, StatusMoment } from "@/registry/modelTypes"
import type { PermitState } from "@/core/permitState"
import type { StatusColor, TypeDef } from "@/registry/types"
import type { RuleError } from "@/core/ptwErrors"

/** The fixed palette, without green and red (the state and release colours). Order = picker order. */
export const STATUS_COLORS: readonly StatusColor[] = ["azul", "indigo", "violeta", "ciano", "ambar", "rosa", "terracota", "cinza"]
export const STATUS_COLOR_NAME: Record<StatusColor, string> = {
  azul: "Azul", indigo: "Índigo", violeta: "Violeta", ciano: "Ciano", ambar: "Âmbar", rosa: "Rosa", terracota: "Terracota", cinza: "Cinza",
}
/** Ink of each colour: the dot and the outline of the chip (AA on white and on the dark canvas). */
export const STATUS_COLOR_HEX: Record<StatusColor, string> = {
  azul: "#2563eb", indigo: "#4f46e5", violeta: "#7c3aed", ciano: "#0e7490", ambar: "#b45309", rosa: "#db2777", terracota: "#c2410c", cinza: "#64748b",
}
export const isStatusColor = (c: unknown): c is StatusColor => typeof c === "string" && (STATUS_COLORS as readonly string[]).includes(c)

/** At most this many statuses per stage and moment. */
export const STATUS_PER_MOMENT = 3
export const MOMENT_LABEL: Record<StatusMoment, string> = { chegada: "Ao chegar nesta etapa", conclusao: "Ao concluir esta etapa" }

const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase()
/** Names of the system the client may not give a status (same list as `ptw.status_label_reserved`). */
const RESERVED = new Set(["rascunho", "em analise", "devolvida", "emitida", "ativa", "suspensa", "entregue", "encerrada", "cancelada", "expirada",
  "trabalho liberado", "trabalho nao liberado", "liberado", "nao liberado"])
export const statusLabelReserved = (label: string) => RESERVED.has(fold(label))
export const RESERVED_STATUS_MESSAGE = "Esse nome é de um estado do sistema; use um nome do seu processo"

/** The statuses of one stage and moment, in order. */
export const stageStatusIds = (stage: Pick<Stage, "statuses">, moment: StatusMoment): string[] =>
  (stage.statuses ?? []).filter((s) => s.moment === moment).map((s) => s.typeId)

/** Writes one moment's list back into the stage (other moment untouched; at most 3, no repeats). */
export function withStageStatuses(stage: Stage, moment: StatusMoment, ids: string[]): Stage {
  const keep = (stage.statuses ?? []).filter((s) => s.moment !== moment)
  const list = [...new Set(ids)].slice(0, STATUS_PER_MOMENT).map((typeId) => ({ typeId, moment }))
  const order = (m: StatusMoment) => (m === "chegada" ? 0 : 1)
  const statuses = [...keep, ...list].sort((a, b) => order(a.moment) - order(b.moment))
  const { statuses: _old, ...rest } = stage
  void _old
  return statuses.length ? { ...rest, statuses } : rest
}

/** One stage of the rail, as `permitView.buildRail` sees it (only what this needs). */
export interface RailStep { stage: Pick<Stage, "statuses">; status: "feita" | "atual" | "futura" | "pulada" }

export interface BusinessStatus {
  /** The catalog entries to show, in order (inactive ones included: the version still names them). */
  items: TypeDef[]
  /** Cancelada or Expirada: the last status the permit had, shown in grey as "Último status". */
  last: boolean
}

/**
 * The business status of a permit (SPEC 025 §4.3), from its own version's stages:
 * 1. the current stage's "ao chegar" statuses;
 * 2. else the "ao concluir" statuses of the last DONE stage that has some (a skipped stage is not done);
 * 3. else none. Without the server nothing is shown (it could look confirmed).
 */
export function businessStatus(rail: readonly RailStep[], catalog: readonly TypeDef[], o: { state: PermitState; serverDown?: boolean }): BusinessStatus | null {
  if (o.serverDown) return null
  const pick = (ids: string[]) => ids.map((id) => catalog.find((t) => t.id === id)).filter((t): t is TypeDef => !!t)
  let items: TypeDef[] = []
  const at = rail.find((r) => r.status === "atual")
  if (at) items = pick(stageStatusIds(at.stage, "chegada"))
  if (!items.length) {
    for (let i = rail.length - 1; i >= 0; i--) {
      if (rail[i].status !== "feita") continue
      const found = pick(stageStatusIds(rail[i].stage, "conclusao"))
      if (found.length) { items = found; break }
    }
  }
  if (!items.length) return null
  return { items, last: o.state === "cancelada" || o.state === "expirada" }
}

/** Plain text of a business status ("Aguardando EHS · Em bloqueio"), for search, sort and print. */
export const businessStatusText = (b: BusinessStatus | null) => (b ? b.items.map((t) => t.label).join(" · ") : "")

/**
 * What the database refuses in a version's stage statuses (as `ptw.stage_status` does): a status that
 * is not in the catalog (23503), more than 3 per stage and moment (23514), the same one twice in a
 * moment (23505). Null when the version is fine.
 */
export function stageStatusDenied(stages: readonly Pick<Stage, "name" | "statuses">[], catalog: readonly Pick<TypeDef, "id">[]): RuleError | null {
  for (const st of stages) {
    for (const m of ["chegada", "conclusao"] as const) {
      const ids = stageStatusIds(st, m)
      if (ids.some((id) => !catalog.some((t) => t.id === id))) return { code: "23503", message: `A etapa “${st.name}” usa um status que não está no catálogo` }
      if (ids.length > STATUS_PER_MOMENT) return { code: "23514", message: `A etapa “${st.name}” passa de ${STATUS_PER_MOMENT} status ${m === "chegada" ? "ao chegar" : "ao concluir"}` }
      if (new Set(ids).size !== ids.length) return { code: "23505", message: `A etapa “${st.name}” repete um status` }
    }
  }
  return null
}

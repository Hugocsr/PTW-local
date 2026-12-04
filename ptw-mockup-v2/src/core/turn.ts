/**
 * Who acts on a PT now and who comes after (the "Agora / Depois" block): the stage, who may sign it now
 * (names only for the current stage: eligibility of a later one can still change) and the cargo of the
 * next one. Read from the rail (`railOf`), nothing stored; `nextLabel` stays the short form for lists.
 */
import type { RoleCheck } from "./eligibility.ts"
import { isFinalState, pendingSlot, type StageView } from "./permitView.ts"
import { awaitsResume } from "./stopResume.ts"
import type { Permit } from "../permit/types.ts"
import type { Person } from "../registry/types.ts"

export interface TurnNow {
  /** The rail stage it belongs to (null for the Escopo and a Retomada). */
  stageId: string | null
  stage: string
  /** What is done there: "Assina", "Envia", "Preenche", "Retoma". */
  action: string
  /** Who may act now (eligible, ok), the session's person first. */
  who: { id: string; name: string }[]
  /** The cargo(s) asked for, or "solicitante" / the indicated person. */
  role: string
  /** Nobody can act now: the first reason, said as a sentence. */
  nobody: string | null
}
export interface Turn { now: TurnNow | null; then: { stageId: string; stage: string; role: string } | null }

type RoleLabel = (roleId: string) => string

const rolesOf = (v: StageView | undefined, roleLabel: RoleLabel): string => {
  const slot = v?.slots.find((s) => !s.satisfied)?.slot ?? v?.slots[0]?.slot
  if (!slot) return "Não informado"
  return slot.roleIds.length ? slot.roleIds.map(roleLabel).join(" ou ") : "Pessoa indicada"
}

export function turnOf(p: Permit, rail: StageView[], people: Person[], roleLabel: RoleLabel, meId: string, resume: RoleCheck[] = []): Turn {
  if (isFinalState(p.state)) return { now: null, then: null }
  const order = (list: { id: string; name: string }[]) => [...list.filter((x) => x.id === meId), ...list.filter((x) => x.id !== meId)]
  const author = people.find((x) => x.id === p.authorId)
  const atual = rail.findIndex((s) => s.status === "atual")
  const after = (i: number) => rail.slice(i + 1).find((s) => s.status === "futura")
  if (p.state === "rascunho" || p.state === "devolvida") {
    const first = rail[0]
    const next = rail[1]
    return {
      now: { stageId: first?.stage.id ?? null, stage: first?.stage.name ?? "Solicitação", action: p.state === "devolvida" ? "Reenvia" : "Envia", who: author ? [{ id: author.id, name: author.name }] : [], role: "Solicitante", nobody: null },
      then: next ? { stageId: next.stage.id, stage: next.stage.name, role: rolesOf(next, roleLabel) } : null,
    }
  }
  if (awaitsResume(p)) {
    const ok = resume.filter((e) => e.ok).map((e) => ({ id: e.person.id, name: e.person.name }))
    const cur = atual >= 0 ? rail[atual] : undefined
    return {
      now: { stageId: null, stage: cur ? `Retomada (antes de ${cur.stage.name})` : "Retomada", action: "Retoma", who: order(ok), role: "Quem pode emitir a PT", nobody: ok.length ? null : `Ninguém pode retomar agora${resume[0]?.reasons[0] ? `: ${resume[0].reasons[0]}` : ""}.` },
      then: cur ? { stageId: cur.stage.id, stage: cur.stage.name, role: rolesOf(cur, roleLabel) } : null,
    }
  }
  const pend = pendingSlot(rail, p.answers)
  if (!pend) return { now: null, then: null }
  const ok = pend.view.eligible.filter((e) => e.ok).map((e) => ({ id: e.person.id, name: e.person.name }))
  const slot = pend.view.slot
  const indicated = slot.personId ? people.find((x) => x.id === slot.personId)?.name : undefined
  const role = slot.roleIds.length ? slot.roleIds.map(roleLabel).join(" ou ") : indicated ?? "Pessoa indicada"
  const nx = after(atual)
  return {
    now: { stageId: pend.stage.id, stage: pend.stage.name, action: "Assina", who: order(ok), role, nobody: ok.length ? null : `Ninguém pode assinar agora${pend.view.eligible[0]?.reasons[0] ? `: ${pend.view.eligible[0].reasons[0]}` : ""}.` },
    then: nx ? { stageId: nx.stage.id, stage: nx.stage.name, role: rolesOf(nx, roleLabel) } : null,
  }
}

/** "Etapa 4 de 7 · 3 concluídas": where the PT is and how much is behind it (a stage not done is passed, not done). */
export function progressOf(statuses: ("feita" | "atual" | "futura" | "pulada")[]): { n: number; total: number; done: number } {
  const total = statuses.length
  const i = statuses.indexOf("atual")
  return { n: i < 0 ? total : i + 1, total, done: statuses.filter((s) => s === "feita").length }
}

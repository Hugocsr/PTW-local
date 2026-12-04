import { describe, expect, it } from "vitest"
import { progressOf, turnOf } from "./turn"
import type { StageView } from "./permitView"
import type { Permit } from "../permit/types"
import type { Person } from "../registry/types"

const person = (id: string, name: string) => ({ id, name }) as Person
const people = [person("a", "Ana Lima"), person("b", "Bruno Reis"), person("c", "Carla Dias")]
const stage = (id: string, name: string, roleIds: string[], status: StageView["status"], eligible: Person[] = [], satisfied = status === "feita"): StageView => ({
  stage: { id, name } as StageView["stage"], status,
  slots: [{ slot: { id: `s-${id}`, roleIds, required: true } as unknown as StageView["slots"][0]["slot"], signed: [], struck: [], satisfied, eligible: eligible.map((p) => ({ person: p, ok: true, reasons: [] })) }],
})
const base = { id: "p", authorId: "a", answers: {}, holdReason: null, resumedReason: null } as unknown as Permit
const roleLabel = (id: string) => ({ r1: "Emitente", r2: "Executante" })[id] ?? id

describe("turnOf: Agora / Depois", () => {
  const rail = [stage("1", "Solicitação", [], "feita"), stage("2", "Emissão", ["r1"], "atual", [people[1], people[2]], false), stage("3", "Aceite no campo", ["r2"], "futura")]

  it("names who may sign now (the session's person first) and only the cargo after", () => {
    const t = turnOf({ ...base, state: "em_analise" }, rail, people, roleLabel, "c")
    expect(t.now).toEqual({ stageId: "2", stage: "Emissão", action: "Assina", who: [{ id: "c", name: "Carla Dias" }, { id: "b", name: "Bruno Reis" }], role: "Emitente", nobody: null })
    expect(t.then).toEqual({ stageId: "3", stage: "Aceite no campo", role: "Executante" })
  })

  it("a draft or a returned PT is the requester's; nothing on a finished one", () => {
    const draft = [stage("1", "Solicitação", [], "atual", [], false), stage("2", "Emissão", ["r1"], "futura")]
    expect(turnOf({ ...base, state: "devolvida" }, draft, people, roleLabel, "b").now).toMatchObject({ stage: "Solicitação", action: "Reenvia", who: [{ id: "a" }], role: "Solicitante" })
    expect(turnOf({ ...base, state: "encerrada" }, rail, people, roleLabel, "a")).toEqual({ now: null, then: null })
  })

  it("a stopped PT waits for the Retomada (whoever may issue), then the stage it stopped in", () => {
    const stopped = { ...base, state: "ativa", holdReason: "Vazamento" } as Permit
    const resume = [{ person: people[1], ok: true, reasons: [] }, { person: people[2], ok: false, reasons: ["fora do escopo"] }]
    const t = turnOf(stopped, rail, people, roleLabel, "a", resume)
    expect(t.now).toEqual({ stageId: null, stage: "Retomada (antes de Emissão)", action: "Retoma", who: [{ id: "b", name: "Bruno Reis" }], role: "Quem pode emitir a PT", nobody: null })
    expect(t.then).toMatchObject({ stageId: "2", stage: "Emissão" })
    expect(turnOf(stopped, rail, people, roleLabel, "a", [resume[1]]).now?.nobody).toBe("Ninguém pode retomar agora: fora do escopo.")
  })

    it("says when nobody can act", () => {
    const stuck = [stage("1", "Emissão", ["r1"], "atual", [], false)]
    stuck[0].slots[0].eligible = [{ person: people[1], ok: false, reasons: ["conta vencida"] }]
    expect(turnOf({ ...base, state: "em_analise" }, stuck, people, roleLabel, "a").now?.nobody).toBe("Ninguém pode assinar agora: conta vencida.")
  })
})

describe("progressOf", () => {
  it("counts where it is and what is done (a skipped stage is passed, not done)", () => {
    expect(progressOf(["feita", "pulada", "atual", "futura"])).toEqual({ n: 3, total: 4, done: 1 })
    expect(progressOf(["feita", "feita"])).toEqual({ n: 2, total: 2, done: 2 })
  })
})

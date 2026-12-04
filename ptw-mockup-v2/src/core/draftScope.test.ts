import { describe, expect, it } from "vitest"
import { scopeProblems, windowProblem, type ScopeInput } from "./draftScope"
import { PLACE_LOST } from "./locationPicker"

const ok: ScopeInput = {
  templateId: "t", scope: "Troca do contator", locationId: "l", placeLost: false, assetIds: ["a"],
  windowStart: "2026-11-10T08:00:00-03:00", windowEnd: "2026-11-10T12:00:00-03:00", maxWindowHours: 12, teamProblem: "", held: [],
}

describe("draftScope: what still stops etapa 1 · Escopo", () => {
  it("a complete scope has no problem", () => {
    expect(scopeProblems(ok)).toEqual([])
  })

  it("a requester not allowed at the place is said on the place (PTW08 before Enviar)", () => {
    expect(scopeProblems({ ...ok, requesterProblem: "Você não pode solicitar PT neste local: fora do escopo." })).toEqual([{ field: "local", text: "Você não pode solicitar PT neste local: fora do escopo.", kind: "problem" }])
  })

  it("lists everything missing in the order of the form", () => {
    const p = scopeProblems({ ...ok, templateId: "", scope: " ", locationId: "", assetIds: [], windowStart: "", teamProblem: "Troque Ana na equipe: conta vencida." })
    expect(p.map((x) => x.field)).toEqual(["modelo", "servico", "local", "janela", "equipe"])
    expect(p[0]).toEqual({ field: "modelo", text: "Escolha o modelo.", kind: "missing" })
  })

  it("asks for at least one asset once the place is chosen (PTW04), and says which asset is held (PTW10)", () => {
    expect(scopeProblems({ ...ok, assetIds: [] })).toEqual([{ field: "ativos", text: "Escolha ao menos um ativo.", kind: "missing" }])
    expect(scopeProblems({ ...ok, held: ["B-EV-05 já está na PT-00427 (Emitida).", "B-EV-05 já está na PT-00427 (Emitida)."] })).toEqual([{ field: "ativos", text: "B-EV-05 já está na PT-00427 (Emitida).", kind: "problem" }])
  })

  it("a place that stopped qualifying says so (SPEC 017)", () => {
    expect(scopeProblems({ ...ok, placeLost: true })).toEqual([{ field: "local", text: PLACE_LOST, kind: "problem" }])
    // A lost place with no asset left: both are said, place first.
    expect(scopeProblems({ ...ok, placeLost: true, assetIds: [] }).map((p) => p.field)).toEqual(["local", "ativos"])
  })

  it("checks the window order, then the model's limit (PTW31)", () => {
    expect(windowProblem("", ok.windowEnd)).toBe("Informe o início e o fim da janela.")
    expect(windowProblem(ok.windowEnd, ok.windowStart)).toBe("O fim da janela precisa ser depois do início.")
    expect(scopeProblems({ ...ok, maxWindowHours: 2 })[0]).toEqual({ field: "janela", text: "A janela passa do prazo máximo deste modelo (até 2 horas).", kind: "problem" })
    // A half-typed end (no valid instant) is not a window.
    expect(windowProblem(ok.windowStart, "não é data")).toBe("Informe o início e o fim da janela.")
    expect(scopeProblems({ ...ok, maxWindowHours: null })).toEqual([])
  })
})

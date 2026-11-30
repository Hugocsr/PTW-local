import { describe, expect, it } from "vitest"
import { answerProblem, formProblem } from "@/core/formRules"
import { exportarModelo, importarModelo, lerPacote, validarPacote } from "@/core/templatePackage"
import { seed } from "@/registry/seed"
import type { FormSpec } from "@/registry/types"
import { awaiting, blocking, fitSize, KEEP_KEY, missingOf, photoState, skipValid, summarize, verdictOf } from "./rules"
import type { Analysis, Evaluation, Review, VisualItem } from "./types"

const item: VisualItem = { id: "v", kind: "verificacao_visual", label: "Painel", required: true, analysis: "painel_eletrico", min: 1, max: 3, policy: { aa: "block", bb: "info" }, allowSkip: true }
const ev = (key: string, state: Evaluation["state"] = "conferir"): Evaluation => ({ key, state, label: key })
const review = (evaluationKey: string, decision: Review["decision"]): Review => ({ evaluationKey, decision, reviewedBy: "p", reviewedAt: "2026-11-30T10:00:00Z" })
const an = (evaluations: Evaluation[], reviews: Review[] = [], extra: Partial<Analysis> = {}, requestNewPhoto = false): Analysis => ({
  id: "an", permitId: "p", itemId: "v", attachmentId: "f1", analysisKey: "painel_eletrico", status: "concluida", attempt: 1, requestedAt: "2026-11-30T10:00:00Z",
  result: { schemaVersion: 1, requestNewPhoto, evaluations, provider: { key: "fake", label: "Fake" } }, reviews, ...extra,
})

describe("visual-analysis · veredito", () => {
  it("só 'conferir' pede a pessoa; a política decide o que ela precisa fazer", () => {
    expect(verdictOf(ev("a", "sem_alerta"), "block", undefined)).toEqual({ kind: "sem_alerta" })
    expect(verdictOf(ev("bb"), "info", undefined)).toEqual({ kind: "observacao" })
    expect(verdictOf(ev("aa"), "block", undefined)).toEqual({ kind: "conferir" })
    expect(verdictOf(ev("aa"), "block", review("aa", "confirmado"))).toEqual({ kind: "confirmado", blocks: true })
    expect(verdictOf(ev("aa"), "confirm", review("aa", "confirmado"))).toEqual({ kind: "confirmado", blocks: false })
    expect(verdictOf(ev("aa"), "block", review("aa", "descartado"))).toEqual({ kind: "descartado" })
  })
  it("pendências e bloqueios seguem a política (ausente = confirmar)", () => {
    const a = an([ev("aa"), ev("bb"), ev("cc")])
    expect(awaiting(a, item).map((e) => e.key)).toEqual(["aa", "cc"])
    expect(blocking(an([ev("aa")], [review("aa", "confirmado")]), item)).toHaveLength(1)
    expect(blocking(an([ev("aa")], [review("aa", "descartado")]), item)).toHaveLength(0)
    expect(summarize(a, item)).toMatchObject({ toConfirm: 2, observations: 1 })
  })
  it("estado da foto: sem análise, analisando, falhou, refazer (até 'Manter assim'), pronta", () => {
    expect(photoState(undefined)).toBe("sem_analise")
    expect(photoState(an([], [], { status: "pendente" }))).toBe("analisando")
    expect(photoState(an([], [], { status: "falhou", error: "indisponivel" }))).toBe("falhou")
    expect(photoState(an([ev("aa")], [], {}, true))).toBe("refazer")
    expect(photoState(an([ev("aa")], [review(KEEP_KEY, "descartado")], {}, true))).toBe("pronta")
    expect(photoState(an([ev("aa")]))).toBe("pronta")
  })
})

describe("visual-analysis · o que falta (espelho de ptw.visual_missing)", () => {
  const map = (a?: Analysis) => new Map(a ? [["f1", a]] : [])
  it("pular exige a justificativa de 10+ letras e o item permitir", () => {
    expect(skipValid(item, { skip: { reason: "curta" } })).toBe(false)
    expect(skipValid(item, { skip: { reason: "painel sem acesso hoje" } })).toBe(true)
    expect(skipValid({ allowSkip: false }, { skip: { reason: "painel sem acesso hoje" } })).toBe(false)
    expect(missingOf(item, [], map(), { reason: "painel sem acesso hoje" })).toBeNull()
  })
  it("sem foto, aguardando, falha, conferência pendente, completo", () => {
    expect(missingOf(item, [], map())).toBe("Painel")
    expect(missingOf({ ...item, required: false }, [], map())).toBeNull()
    expect(missingOf(item, ["f1"], map())).toMatch(/aguardando/)
    expect(missingOf(item, ["f1"], map(an([], [], { status: "falhou", error: "indisponivel" })))).toMatch(/falhou/)
    expect(missingOf(item, ["f1"], map(an([ev("aa")])))).toBe("Falta conferir: aa")
    expect(missingOf(item, ["f1"], map(an([ev("aa")], [], {}, true)))).toMatch(/nova foto/)
    expect(missingOf(item, ["f1"], map(an([ev("aa")], [review("aa", "confirmado")])))).toBeNull()
  })
})

describe("visual-analysis · cópia reduzida", () => {
  it("reduz pelo lado maior e nunca amplia", () => {
    expect(fitSize(4000, 3000, 2048)).toEqual({ width: 2048, height: 1536 })
    expect(fitSize(800, 600, 2048)).toEqual({ width: 800, height: 600 })
  })
})

describe("verificacao_visual · regra do formulário e pacote de modelo", () => {
  const ST = "019a0999-0000-7000-8000-000000000001"
  const F = "019a0999-0000-7000-8000-0000000000f1"
  const form: FormSpec = { sections: [{ id: "s", title: "S", stageId: ST, items: [item] }] }
  it("formulário válido; política ou limite inválido é recusado", () => {
    expect(formProblem(form)).toBeNull()
    expect(formProblem({ sections: [{ ...form.sections[0]!, items: [{ ...item, min: 4, max: 2 }] }] })).toMatch(/fotos/)
    expect(formProblem({ sections: [{ ...form.sections[0]!, items: [{ ...item, policy: { aa: "x" as never } }] }] })).toMatch(/política/)
  })
  it("resposta: anexos da PT, até o máximo, justificativa textual", () => {
    const ctx = { permitId: "P", permitAssetIds: [], people: [], attachments: [{ id: F, permitId: "P", kind: "foto" as const }], optionLists: [], pathIds: [], today: "2026-11-30", now: "2026-11-30T10:00:00-03:00" }
    expect(answerProblem(form, "v", { t: "verificacao_visual", files: [F] } as never, ctx)).toBeNull()
    expect(answerProblem(form, "v", { t: "verificacao_visual", files: [], skip: { reason: "painel sem acesso hoje" } } as never, ctx)).toBeNull()
    expect(answerProblem(form, "v", { t: "verificacao_visual", files: [F, F, F, F] } as never, ctx)).not.toBeNull()
  })
  it("o modelo com o item sai e volta pelo pacote sem perder nada", () => {
    const base = seed.templates[0]!
    const ver = base.versions[0]!
    const tpl = { ...base, versions: [{ ...ver, form: { sections: [{ id: "s", title: "S", stageId: ver.stages[0]!.id, items: [item] }] } }] }
    const pacote = exportarModelo(tpl, seed, { agora: "2026-11-30T10:00:00-03:00", versaoId: ver.id })
    const lido = lerPacote(JSON.stringify(pacote))
    expect(lido.erro).toBeNull()
    expect(validarPacote(lido.pacote, seed, "2026-11-30T10:00:00-03:00").problemas.filter((p) => p.nivel === "erro")).toEqual([])
    const r = importarModelo(lido.pacote, { ...seed, templates: [] }, { agora: "2026-11-30T10:00:00-03:00" })
    const out = r.rascunho!.versao.form!.sections.flatMap((s) => s.items).find((i) => i.kind === "verificacao_visual")
    expect(out).toMatchObject({ analysis: "painel_eletrico", min: 1, max: 3, policy: { aa: "block", bb: "info" }, allowSkip: true })
  })
})

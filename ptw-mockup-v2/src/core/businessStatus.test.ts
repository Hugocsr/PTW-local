import { describe, expect, it } from "vitest"
import type { Stage } from "@/registry/modelTypes"
import type { TypeDef } from "@/registry/types"
import { businessStatus, businessStatusText, stageStatusDenied, statusLabelReserved, STATUS_COLORS, withStageStatuses, type RailStep } from "./businessStatus"
import { exportarModelo, importarModelo, aplicarImportacao } from "./templatePackage"
import { uniqueDenied } from "./registryRules"
import { seed } from "@/registry/seed"
import { registryStep, type Action, type WithId } from "@/data/memory/registry"
import { copyVersion } from "./templateVersions"
import permitStateSrc from "./permitState.ts?raw"
import permitViewSrc from "./permitView.ts?raw"
import signingSrc from "./signing.ts?raw"
import stopResumeSrc from "./stopResume.ts?raw"
import reducerSrc from "@/permit/reducer.ts?raw"

const T = (id: string, label: string, active = true): TypeDef => ({ id, label, active, color: "azul" })
const CAT = [T("a", "Aguardando EHS"), T("b", "Bloqueio executado"), T("c", "Em execução"), T("x", "Antigo", false)]
const st = (statuses: Stage["statuses"]): Stage => ({ id: Math.random().toString(36), name: "Etapa", slots: [], ...(statuses ? { statuses } : {}) })
const rail = (...steps: [Stage, RailStep["status"]][]): RailStep[] => steps.map(([stage, status]) => ({ stage, status }))
const ids = (b: ReturnType<typeof businessStatus>) => b?.items.map((t) => t.id) ?? null

describe("SPEC 025 · status de negócio (só rótulo, calculado da trilha)", () => {
  const s1 = st([{ typeId: "a", moment: "chegada" }])
  const s2 = st([{ typeId: "b", moment: "conclusao" }])
  const s3 = st(undefined)
  const s4 = st([{ typeId: "c", moment: "chegada" }, { typeId: "x", moment: "chegada" }])

  it("1. a etapa atual com status ao chegar", () => {
    expect(ids(businessStatus(rail([s1, "atual"], [s2, "futura"]), CAT, { state: "rascunho" }))).toEqual(["a"])
  })
  it("2. etapa atual sem status: o ao concluir da última concluída que tenha", () => {
    expect(ids(businessStatus(rail([s1, "feita"], [s2, "feita"], [s3, "atual"]), CAT, { state: "emitida" }))).toEqual(["b"])
  })
  it("3. nada configurado: nenhum", () => {
    expect(businessStatus(rail([s3, "atual"]), CAT, { state: "em_analise" })).toBeNull()
  })
  it("4. encerrada: o ao concluir da última etapa", () => {
    expect(ids(businessStatus(rail([s1, "feita"], [s2, "feita"], [s3, "feita"]), CAT, { state: "encerrada" }))).toEqual(["b"])
  })
  it("5. cancelada e expirada: último status, em cinza", () => {
    const b = businessStatus(rail([s1, "atual"]), CAT, { state: "cancelada" })
    expect(b?.last).toBe(true)
    expect(businessStatus(rail([s1, "atual"]), CAT, { state: "expirada" })?.last).toBe(true)
    expect(businessStatus(rail([s1, "atual"]), CAT, { state: "ativa" })?.last).toBe(false)
  })
  it("6. etapa pulada não conta como concluída", () => {
    expect(businessStatus(rail([s2, "pulada"], [s3, "atual"]), CAT, { state: "suspensa" })).toBeNull()
  })
  it("7. vários no mesmo momento, na ordem; inativo continua aparecendo", () => {
    expect(ids(businessStatus(rail([s4, "atual"]), CAT, { state: "ativa" }))).toEqual(["c", "x"])
    expect(businessStatusText(businessStatus(rail([s4, "atual"]), CAT, { state: "ativa" }))).toBe("Em execução · Antigo")
  })
  it("9. sem servidor: nada (pareceria confirmado)", () => {
    expect(businessStatus(rail([s1, "atual"]), CAT, { state: "ativa", serverDown: true })).toBeNull()
  })
})

describe("SPEC 025 · regras do catálogo e das etapas", () => {
  it("nomes do sistema recusados, sem diferenciar maiúsculas nem acentos", () => {
    for (const n of ["Ativa", " EM ANALISE ", "Em análise", "Trabalho liberado", "trabalho não liberado", "Liberado"]) expect(statusLabelReserved(n), n).toBe(true)
    for (const n of ["Aguardando EHS", "Ativação pendente", "Liberação em campo"]) expect(statusLabelReserved(n), n).toBe(false)
  })
  it("paleta sem verde nem vermelho", () => {
    expect(STATUS_COLORS).toHaveLength(8)
    expect(STATUS_COLORS.some((c) => /verde|vermelho/.test(c))).toBe(false)
  })
  it("cadastro: status precisa de cor; outra família não tem cor; nome reservado recusado", () => {
    const s = { ...seed, statusTypes: [] }
    expect(uniqueDenied("statusTypes", s, { id: "n", label: "Novo", active: true })?.code).toBe("23514")
    expect(uniqueDenied("statusTypes", s, { id: "n", label: "Novo", active: true, color: "azul" })).toBeNull()
    expect(uniqueDenied("statusTypes", s, { id: "n", label: "Novo", active: true, color: "verde" })?.code).toBe("23514")
    expect(uniqueDenied("roleTypes", s, { id: "n", label: "Novo", active: true, color: "azul" })?.code).toBe("23514")
    expect(uniqueDenied("statusTypes", s, { id: "n", label: "Ativa", active: true, color: "azul" })?.message).toMatch(/estado do sistema/)
  })
  it("etapa: até 3 por momento, sem repetir, só do catálogo", () => {
    const base = st(undefined)
    expect(withStageStatuses(base, "chegada", ["a", "b", "c", "x"]).statuses).toHaveLength(3)
    expect(withStageStatuses(withStageStatuses(base, "conclusao", ["b"]), "chegada", ["a", "a"]).statuses).toEqual([{ typeId: "a", moment: "chegada" }, { typeId: "b", moment: "conclusao" }])
    expect("statuses" in withStageStatuses(withStageStatuses(base, "chegada", ["a"]), "chegada", [])).toBe(false)
    expect(stageStatusDenied([st([{ typeId: "zz", moment: "chegada" }])], CAT)?.code).toBe("23503")
    expect(stageStatusDenied([st([{ typeId: "a", moment: "chegada" }, { typeId: "a", moment: "chegada" }])], CAT)?.code).toBe("23505")
    expect(stageStatusDenied([st(["a", "b", "c", "x"].map((typeId) => ({ typeId, moment: "chegada" as const })))], CAT)?.code).toBe("23514")
    expect(stageStatusDenied([st([{ typeId: "a", moment: "chegada" }])], CAT)).toBeNull()
  })
  it("loja: status inexistente na etapa é recusado; status em uso não sai", () => {
    const tpl = seed.templates[0]
    const ctx = { at: "2026-12-01T10:00:00-03:00", actorId: null, auth: "sessao" as const }
    const withCat = { ...seed, statusTypes: [T("a", "Aguardando EHS")] }
    const draft = { ...copyVersion(tpl.versions[0], 99, "2026-12-01T10:00:00-03:00"), id: "v-new" }
    const put = (statuses: Stage["statuses"]): Action => ({ kind: "update", list: "templates", id: tpl.id,
      fn: (t) => ({ ...(t as unknown as typeof tpl), versions: [...(t as unknown as typeof tpl).versions.filter((v) => v.id !== "v-new"), { ...draft, stages: draft.stages.map((s, i) => (i === 0 ? { ...s, statuses } : s)) }] }) as unknown as WithId })
    const ok = registryStep(withCat, put([{ typeId: "a", moment: "chegada" }]), [], ctx)
    expect(ok.denied?.message).toBeUndefined()
    expect(ok.events.some((e) => e.action === "modelo.etapa.status.incluido")).toBe(true)
    expect(registryStep(withCat, put([{ typeId: "nao-existe", moment: "chegada" }]), [], ctx).denied?.code).toBe("23503")
    expect(registryStep(ok.state, { kind: "removeType", list: "statusTypes", id: "a" }, [], ctx).denied?.code).toBe("23503")
  })
})

describe("SPEC 025 · pacote ptw.modelo/1", () => {
  it("exporta por nome e cor; importa reaproveitando o que a planta tem e criando o resto", () => {
    const tpl = seed.templates[0]
    const ver = tpl.versions[0]
    const marked = { ...ver, stages: ver.stages.map((s, i) => (i === 0 ? { ...s, statuses: [{ typeId: "a", moment: "chegada" as const }, { typeId: "b", moment: "conclusao" as const }] } : s)) }
    const plant = { ...seed, statusTypes: [{ ...T("a", "Aguardando EHS"), color: "ambar" as const }, { ...T("b", "Bloqueio executado"), color: "indigo" as const }], templates: [{ ...tpl, versions: [marked] }] }
    const pkg = exportarModelo(plant.templates[0], plant, { agora: "2026-12-01T10:00:00-03:00", versaoId: ver.id })
    expect(pkg.etapas[0].status).toEqual({ chegada: [{ nome: "Aguardando EHS", cor: "ambar" }], conclusao: [{ nome: "Bloqueio executado", cor: "indigo" }] })
    // Outra planta: já tem "aguardando ehs" (com outro jeito de escrever), não tem "Bloqueio executado".
    const other = { ...seed, templates: [], statusTypes: [{ ...T("mine", "aguardando EHS"), color: "rosa" as const }] }
    let n = 0
    const r = importarModelo(pkg, other, { agora: "2026-12-01T10:00:00-03:00", novoId: (p) => `${p}-${++n}` })
    expect(r.rascunho, JSON.stringify(r.problemas)).not.toBeNull()
    expect(r.rascunho!.statusNovos).toEqual([{ id: expect.any(String), label: "Bloqueio executado", active: true, color: "indigo" }])
    const first = r.rascunho!.versao.stages[0]
    expect(first.statuses).toEqual([{ typeId: "mine", moment: "chegada" }, { typeId: r.rascunho!.statusNovos[0].id, moment: "conclusao" }])
    const applied = aplicarImportacao(other, r.rascunho!)
    expect(applied.statusTypes.map((t) => t.label)).toEqual(["aguardando EHS", "Bloqueio executado"])
  })
  it("nome reservado no pacote fica de fora, com aviso", () => {
    const tpl = seed.templates[0]
    const pkg = exportarModelo(tpl, seed, { agora: "2026-12-01T10:00:00-03:00", versaoId: tpl.versions[0].id })
    pkg.etapas[0].status = { chegada: [{ nome: "Ativa", cor: "azul" }] }
    const r = importarModelo(pkg, { ...seed, templates: [] }, { agora: "2026-12-01T10:00:00-03:00" })
    expect(r.rascunho!.statusNovos).toEqual([])
    expect(r.rascunho!.versao.stages[0].statuses).toBeUndefined()
    expect(r.problemas.some((p) => p.nivel === "aviso" && /estado do sistema/.test(p.mensagem))).toBe(true)
  })
})

describe("SPEC 025 · não interfere nos estados internos", () => {
  it("estado, transições, liberação, assinatura, parada e o redutor da PT não leem o status de negócio", () => {
    for (const [name, src] of Object.entries({ permitStateSrc, permitViewSrc, signingSrc, stopResumeSrc, reducerSrc })) {
      expect(/businessStatus|statusTypes|\.statuses\b/.test(src), name).toBe(false)
    }
  })
})

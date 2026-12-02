import { describe, expect, it } from "vitest"
import type { Permit, SignatureRec } from "@/permit/types"
import type { Stage, TemplateVersion } from "@/registry/types"
import { canInsertStageAt, gapPhase, stageOrderProblem, stagePhase } from "./flowRules"
import { activationDenied } from "./templateVersions"
import { railOf } from "./permitView"
import { stateAfterSign } from "./signing"
import { STATE_TIP } from "./permitTags"

const slot = (id: string, extra: Partial<Stage["slots"][number]> = {}) => ({ id, meaning: id, kind: "cargo" as const, roleIds: ["r"], personId: null, min: 1, required: true, ...extra })
const st = (id: string, kind?: Stage["kind"], extra: Partial<Stage["slots"][number]> = {}): Stage =>
  ({ id, name: id, ...(kind ? { kind } : {}), ...(kind && kind !== "solicitacao" ? { locked: true } : {}), slots: [slot(`s_${id}`, extra)] })
const when = (opt: string) => ({ requiredWhen: { itemId: "etapas", anyOf: [opt] } })

/** SPEC 030: Solicitação → Emissão → Preparação → Isolamento → Aceite no campo → Execução → Teste → Liberação → Religamento → Entrega → Aceite da área. */
const flow = (extra: (o: string) => Partial<Stage["slots"][number]> = () => ({})): Stage[] => [
  st("Solicitação", "solicitacao"), st("Emissão", "emissao"),
  st("Preparação", undefined, extra("prep")), st("Isolamento", undefined, extra("iso")),
  st("Aceite no campo", "aceite_campo"),
  st("Execução", undefined, extra("exe")), st("Teste", undefined, extra("tes")), st("Liberação", undefined, extra("lib")), st("Religamento", undefined, extra("rel")),
  st("Entrega", "entrega"), st("Aceite da área", "aceite_area"),
]

describe("SPEC 030 · onde cabe uma etapa livre", () => {
  const base = [st("Sol", "solicitacao"), st("Emi", "emissao"), st("Ace", "aceite_campo"), st("Ent", "entrega"), st("Are", "aceite_area")]
  it("o + vale antes da Emissão, antes do Aceite no campo e antes da Entrega; nunca antes da Solicitação, entre Entrega e Aceite da área nem no fim", () => {
    expect([0, 1, 2, 3, 4, 5].map((i) => canInsertStageAt(base, i))).toEqual([false, true, true, true, false, false])
    expect([1, 2, 3].map((i) => gapPhase(base, i))).toEqual(["em_analise", "emitida", "ativa"])
  })
  it("a fase de uma etapa livre é a do espaço em que ela está; etapa obrigatória não tem fase", () => {
    const f = flow()
    expect(f.map((_, i) => stagePhase(f, i))).toEqual([null, null, "emitida", "emitida", null, "ativa", "ativa", "ativa", "ativa", null, null])
  })
  it("a ordem: livres antes da Entrega; Solicitação primeiro; obrigatórias em ordem", () => {
    expect(stageOrderProblem(flow())).toBeNull()
    expect(stageOrderProblem([...base.slice(0, 4), st("Limpeza"), base[4]])).toMatch(/Etapa livre “Limpeza” depois da Entrega/)
    expect(stageOrderProblem([...base, st("Depois")])).toMatch(/depois da Entrega/)
    expect(stageOrderProblem([base[1], base[0], ...base.slice(2)])).toMatch(/Solicitação é sempre a primeira/)
    expect(stageOrderProblem([base[0], base[2], base[1], base[3], base[4]])).toMatch(/fora de ordem/)
  })
  it("a ativação recusa etapa livre depois da Entrega (PTW15) e aceita o fluxo da planta", () => {
    const v = (stages: Stage[]) => ({ id: "v", number: 1, status: "rascunho", stages, separation: [], locationTypeIds: [], assetTypeIds: [], workTypeIds: [], createdAt: "", activatedAt: null }) as unknown as TemplateVersion
    expect(activationDenied(v(flow()))).toBeNull()
    expect(activationDenied(v([...base.slice(0, 4), st("Limpeza"), base[4]]))?.code).toBe("PTW15")
  })
})

describe("SPEC 030 · a PT percorre as etapas livres sem mudar de estado fora das obrigatórias", () => {
  const ver = (stages: Stage[]) => ({ id: "v", number: 1, status: "ativa", stages, separation: [], locationTypeIds: [], assetTypeIds: [], workTypeIds: [], createdAt: "", activatedAt: "" }) as unknown as TemplateVersion
  const permit = (state: Permit["state"], answers: Permit["answers"] = {}, resumedReason: string | null = null) =>
    ({ id: "p", revision: 1, state, answers, resumedReason, locationId: "l" }) as unknown as Permit
  const sig = (slotId: string): SignatureRec => ({ id: `g_${slotId}`, permitId: "p", slotId, rev: 1, voidedAt: null, personId: "x", at: "" }) as unknown as SignatureRec
  const signedUpTo = (stages: Stage[], name: string) => stages.slice(0, stages.findIndex((s) => s.name === name)).map((s) => sig(s.slots[0].id))
  const current = (p: Permit, v: TemplateVersion, sigs: SignatureRec[]) => railOf(p, v, sigs, [], [], "2026-12-02").find((x) => x.status === "atual")?.stage.name

  it("todas pedidas: Emitida até o Aceite no campo, Ativa até a Entrega, uma etapa por vez", () => {
    const f = flow(); const v = ver(f)
    // A Emissão assinada leva a Emitida; a próxima é a Preparação.
    expect(stateAfterSign(permit("em_analise"), v, signedUpTo(f, "Preparação"))).toBe("emitida")
    expect(current(permit("emitida"), v, signedUpTo(f, "Preparação"))).toBe("Preparação")
    // Preparação e Isolamento assinados não mudam o estado.
    expect(stateAfterSign(permit("emitida"), v, signedUpTo(f, "Aceite no campo"))).toBe("emitida")
    expect(current(permit("emitida"), v, signedUpTo(f, "Aceite no campo"))).toBe("Aceite no campo")
    expect(stateAfterSign(permit("emitida"), v, signedUpTo(f, "Execução"))).toBe("ativa")
    expect(current(permit("ativa"), v, signedUpTo(f, "Execução"))).toBe("Execução")
    expect(stateAfterSign(permit("ativa"), v, signedUpTo(f, "Entrega"))).toBe("ativa")
    expect(current(permit("ativa"), v, signedUpTo(f, "Entrega"))).toBe("Entrega")
    expect(stateAfterSign(permit("ativa"), v, signedUpTo(f, "Aceite da área"))).toBe("entregue")
  })
  it("opcional por PT (“Obrigatória só quando”): sem a opção marcada, a PT passa direto", () => {
    const f = flow((o) => when(o)); const v = ver(f)
    const sigs = [sig(f[0].slots[0].id), sig(f[1].slots[0].id)]
    expect(current(permit("emitida", { etapas: { t: "marcacao", ids: [] } } as unknown as Permit["answers"]), v, sigs)).toBe("Aceite no campo")
    expect(current(permit("emitida", { etapas: { t: "marcacao", ids: ["iso"] } } as unknown as Permit["answers"]), v, sigs)).toBe("Isolamento")
    const afterField = [...sigs, sig(f[4].slots[0].id)]
    expect(current(permit("ativa", { etapas: { t: "marcacao", ids: ["tes"] } } as unknown as Permit["answers"]), v, afterField)).toBe("Teste")
  })
  it("janela vencida na Execução: a próxima é a Entrega e as livres que faltavam ficam puladas", () => {
    const f = flow(); const v = ver(f)
    const rail = railOf(permit("expirada"), v, signedUpTo(f, "Execução"), [], [], "2026-12-02")
    expect(rail.find((x) => x.status === "atual")?.stage.name).toBe("Entrega")
    expect(rail.filter((x) => x.status === "pulada").map((x) => x.stage.name)).toEqual(["Execução", "Teste", "Liberação", "Religamento"])
  })
  it("o texto da Emitida não promete o aceite como a próxima etapa", () => {
    expect(STATE_TIP.emitida).toMatch(/Faltam as etapas até o aceite no campo/)
  })
})

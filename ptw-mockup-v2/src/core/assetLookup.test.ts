/** SPEC 019: what a scanned tag means for the PT. */
import { describe, expect, it } from "vitest"
import { seed } from "@/registry/seed"
import type { Asset, Location, TypeDef } from "@/registry/types"
import { parseAssetCode } from "@/lib/qrScan"
import { assetFromScan, exactAsset, notAnAsset, type ScanContext } from "./assetLookup"
import { assetCountsByLocation } from "./locationPicker"

const types = [{ id: "tp", label: "Planta", systemKey: "planta" }, { id: "ta", label: "Área", systemKey: "area" }] as unknown as TypeDef[]
const assetTypes = [{ id: "bomba", label: "Bomba" }, { id: "valvula", label: "Válvula" }] as unknown as TypeDef[]
const loc = (id: string, name: string, parentId: string | null, typeId: string): Location => ({ ...seed.locations[0]!, id, code: id.toUpperCase(), name, parentId, typeId, status: "ativo", aliases: [] })
const locations = [loc("p", "Planta Norte", null, "tp"), loc("a1", "Caldeiraria", "p", "ta"), loc("a2", "Digestores", "p", "ta")]
const asset = (id: string, code: string, typeId: string, locationIds: string[], status: Asset["status"] = "ativo"): Asset => ({ ...seed.assets[0]!, id, code, typeId, locationIds, status })
const list = [asset("e1", "BMB-01", "bomba", ["a1"]), asset("e2", "VLV-02", "valvula", ["a1", "a2"]), asset("e3", "BMB-03", "bomba", ["a2"], "inativo"), asset("e4", "BMB-04", "bomba", ["a2"])]
const ctx = (over: Partial<ScanContext> = {}): ScanContext => ({
  assetTypes, assetTypeIds: [], locations, locationTypes: types, locationTypeIds: [], counts: assetCountsByLocation(list, locations, []), locationId: "", taken: [], ...over,
})
const read = (code: string, c: ScanContext) => assetFromScan(code, exactAsset(list, code), c)

describe("parseAssetCode", () => {
  it("lê o código puro e o link do sistema com #ativo/", () => {
    expect(parseAssetCode("  CCM-L2-01 ")).toBe("CCM-L2-01")
    expect(parseAssetCode("https://ptw.planta/#ativo/CCM%20L2")).toBe("CCM L2")
  })
  it("recusa outros links, texto de várias linhas, vazio e código longo", () => {
    expect(parseAssetCode("https://ptw.planta/#pt/01a1cab9")).toBeNull()
    expect(parseAssetCode("https://exemplo.com")).toBeNull()
    expect(parseAssetCode("a\nb")).toBeNull()
    expect(parseAssetCode("   ")).toBeNull()
    expect(parseAssetCode("x".repeat(65))).toBeNull()
  })
})

describe("exactAsset", () => {
  it("acha pelo código inteiro, sem diferenciar maiúsculas, e não pelo trecho", () => {
    expect(exactAsset(list, "bmb-01")?.id).toBe("e1")
    expect(exactAsset(list, "BMB")).toBeUndefined()
  })
})

describe("assetFromScan", () => {
  it("ativo ativo, tipo aceito: devolve o ativo e o local onde ele está", () => {
    const out = read("BMB-01", ctx())
    expect(out.ok && out.places.map((p) => p.id)).toEqual(["a1"])
  })
  it("dois locais aceitos: devolve os dois para a pessoa escolher", () => {
    const out = read("VLV-02", ctx())
    expect(out.ok && out.places.map((p) => p.id)).toEqual(["a1", "a2"])
  })
  it("recusa com o motivo e, quando achou, com o ativo lido (SPEC 028)", () => {
    expect(read("ZZZ", ctx())).toEqual({ ok: false, reason: "nao_encontrado", code: "ZZZ", title: "Ativo não encontrado", message: "Nenhum ativo com o código ZZZ. Confira a etiqueta ou digite o código." })
    const inactive = read("BMB-03", ctx())
    expect(!inactive.ok && [inactive.reason, inactive.asset?.id, inactive.title, inactive.message]).toEqual(["inativo", "e3", "Não pode entrar nesta PT", "Este ativo está inativo no cadastro."])
    const type = read("BMB-01", ctx({ assetTypeIds: ["valvula"], modelName: "Trabalho a quente" }))
    expect(!type.ok && [type.reason, type.asset?.id, type.message, type.accepts]).toEqual(["tipo", "e1", "O modelo “Trabalho a quente” não aceita ativos do tipo Bomba.", "Aceita: Válvula."])
    const noName = read("BMB-01", ctx({ assetTypeIds: ["valvula"] }))
    expect(!noName.ok && noName.message).toBe("O modelo escolhido não aceita ativos do tipo Bomba.")
    const taken = read("BMB-01", ctx({ taken: ["e1"], locationId: "a1" }))
    expect(!taken.ok && [taken.reason, taken.asset?.id, taken.title]).toEqual(["ja_na_pt", "e1", "Este ativo já está nesta PT"])
  })
  it("tipos aceitos: em ordem, até 5 e depois 'e mais N'", () => {
    const many = Array.from({ length: 7 }, (_, i) => ({ id: `t${i}`, label: `Tipo ${String.fromCharCode(71 - i)}` })) as unknown as TypeDef[]
    const out = read("BMB-01", ctx({ assetTypes: [...assetTypes, ...many], assetTypeIds: many.map((t) => t.id) }))
    expect(!out.ok && out.accepts).toBe("Aceita: Tipo A, Tipo B, Tipo C, Tipo D, Tipo E e mais 2.")
    const two = read("BMB-01", ctx({ assetTypes: [...assetTypes, ...many], assetTypeIds: ["valvula", "t0"] }))
    expect(!two.ok && two.accepts).toBe("Aceita: Tipo G e Válvula.")
  })
  it("QR que não é de ativo mostra o que foi lido, cortado em 40", () => {
    const out = notAnAsset("https://exemplo.com/" + "x".repeat(60))
    expect(!out.ok && out.message).toBe(`Este QR Code não é de um ativo (lido: “https://exemplo.com/${"x".repeat(20)}…”).`)
    expect(!notAnAsset("  ").ok && (notAnAsset("  ") as { message: string }).message).toBe("Este QR Code não é de um ativo.")
  })
  it("com local já escolhido e ativo dentro dele: o local fica", () => {
    const out = read("VLV-02", ctx({ locationId: "a2", taken: ["e4"] }))
    expect(out.ok && out.places.map((p) => p.id)).toEqual(["a2"])
  })
  it("com ativos já na PT, ativo de outro local é recusado; sem ativos, o local muda", () => {
    const no = read("BMB-01", ctx({ locationId: "a2", taken: ["e4"] }))
    expect(!no.ok && [no.reason, no.asset?.id]).toEqual(["outro_local", "e1"])
    expect(!no.ok && no.message).toBe("Este ativo está em Planta Norte › Caldeiraria. Esta PT é de Planta Norte › Digestores: retire os outros ativos para trocar o local.")
    const yes = read("BMB-01", ctx({ locationId: "a2", taken: [] }))
    expect(yes.ok && yes.places.map((p) => p.id)).toEqual(["a1"])
  })
  it("local que o modelo não aceita: recusa", () => {
    const out = read("BMB-01", ctx({ locationTypeIds: ["outro"] }))
    expect(!out.ok && [out.reason, out.asset?.id, out.message]).toEqual(["local_nao_aceito", "e1", "O modelo escolhido não aceita o local deste ativo (Planta Norte › Caldeiraria)."])
  })
})

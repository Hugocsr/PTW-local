/**
 * Suíte de CONFORMIDADE de adaptadores de análise visual (SPEC 020 §5.10). Todo adaptador novo
 * precisa passar nela: devolve só chaves e estados canônicos, respeita os limites declarados,
 * traduz erro/tempo esgotado/foto recusada para códigos canônicos e nunca devolve segredo.
 */
import { describe, expect, it } from "vitest"
import { ANALYSES } from "../src/vision/analyses/index.js"
import { EVALUATION_STATES, FAILURE_CODES, isVisualResult } from "../src/vision/canonical.js"
import { ProviderError, type VisionProvider } from "../src/vision/port.js"

export interface Conformance {
  provider: () => VisionProvider
  /** Arruma o mundo para cada situação e devolve a imagem a enviar. */
  arrange: {
    ok(): Promise<Uint8Array> | Uint8Array
    withFindings(): Promise<Uint8Array> | Uint8Array
    unavailable(): Promise<Uint8Array> | Uint8Array
    refused(): Promise<Uint8Array> | Uint8Array
    invalid(): Promise<Uint8Array> | Uint8Array
  }
  /** Valores secretos que não podem aparecer em nenhuma saída. */
  secrets?: string[]
}

export function describeProviderConformance(name: string, c: Conformance): void {
  describe(`conformidade do adaptador: ${name}`, () => {
    const analysisKey = "painel_eletrico"
    const fail = async (image: Uint8Array, mime = "image/jpeg") => {
      try { await c.provider().analyze({ image, mime, analysisKey }) } catch (e) { return e }
      throw new Error("devia falhar")
    }

    it("declara capacidades coerentes", () => {
      const p = c.provider()
      expect(p.key).toMatch(/^[a-z][a-z0-9_]{1,30}$/)
      expect(p.label.length).toBeGreaterThan(2)
      expect(p.capabilities.analyses).toContain(analysisKey)
      expect(p.capabilities.mimes.length).toBeGreaterThan(0)
      expect(p.capabilities.maxBytes).toBeGreaterThan(0)
      expect(p.capabilities.timeoutMs).toBeGreaterThan(0)
    })

    it("devolve só o contrato canônico, com as chaves do registro e estados válidos", async () => {
      const { result, raw } = await c.provider().analyze({ image: await c.arrange.withFindings(), mime: "image/jpeg", analysisKey })
      expect(isVisualResult(result)).toBe(true)
      const keys = new Set(ANALYSES[analysisKey]!.checks.map((k) => k.key))
      for (const e of result.evaluations) {
        expect(keys.has(e.key)).toBe(true)
        expect((EVALUATION_STATES as readonly string[]).includes(e.state)).toBe(true)
        expect(e.label).toBe(ANALYSES[analysisKey]!.checks.find((k) => k.key === e.key)!.label) // rótulo do registro, não do provedor
      }
      expect(result.evaluations.some((e) => e.state === "conferir")).toBe(true)
      expect(result.provider.key).toBe(c.provider().key)
      const text = JSON.stringify({ result, raw })
      for (const s of c.secrets ?? []) expect(text).not.toContain(s)
      // Nada do formato do fornecedor vaza para o resultado canônico.
      expect(Object.keys(result).sort()).toEqual(["evaluations", "provider", "requestNewPhoto", "schemaVersion"])
    })

    it("imagem sem ponto a conferir não inventa achado", async () => {
      const { result } = await c.provider().analyze({ image: await c.arrange.ok(), mime: "image/jpeg", analysisKey })
      expect(result.evaluations.filter((e) => e.state === "conferir")).toEqual([])
    })

    it("traduz as falhas para códigos canônicos", async () => {
      for (const [arrange, code] of [[c.arrange.unavailable, "indisponivel"], [c.arrange.refused, "foto_recusada"], [c.arrange.invalid, "resposta_invalida"]] as const) {
        const e = await fail(await arrange())
        expect(e).toBeInstanceOf(ProviderError)
        expect((e as ProviderError).code).toBe(code)
        expect(FAILURE_CODES as readonly string[]).toContain((e as ProviderError).code)
        for (const s of c.secrets ?? []) expect(String((e as Error).message) + (e as ProviderError).detail).not.toContain(s)
      }
    })

    it("recusa análise desconhecida e formato fora dos declarados", async () => {
      const p = c.provider()
      await expect(p.analyze({ image: await c.arrange.ok(), mime: "image/jpeg", analysisKey: "nao_existe" })).rejects.toMatchObject({ code: "foto_recusada" })
      await expect(p.analyze({ image: await c.arrange.ok(), mime: "image/tiff", analysisKey })).rejects.toMatchObject({ code: "foto_recusada" })
    })

    it("o teste de conexão responde", async () => { await expect(c.provider().ready()).resolves.toBeTypeOf("object") })
  })
}

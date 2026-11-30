/** Adaptadores, disjuntor e serviço da análise visual: sem banco, sem rede externa, sem token real. */
import { createServer, type IncomingMessage, type Server } from "node:http"
import type { AddressInfo } from "node:net"
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { Breaker } from "../src/vision/breaker.js"
import { createFake } from "../src/vision/providers/fake.js"
import { createInteliperm, translateInteliperm } from "../src/vision/providers/inteliperm.js"
import { createProvider } from "../src/vision/providers/index.js"
import { ProviderError } from "../src/vision/port.js"
import { describeProviderConformance } from "./vision-conformance.js"

const FAKE_TOKEN = "wk-FAKE-TOKEN-para-teste-0000"

const avaliacao = (tipo: string, estado: string, classe: string | null = null) => ({ id: tipo, tipo, estado, pontuacao: 10, classe_visual: classe, segunda_leitura: null })
const TIPOS = ["componentes_expostos", "bloqueio_visivel", "sinais_dano_termico", "area_sem_isolamento", "protecao_arco", "objeto_no_painel", "agua_no_painel"]
const body = (flag: boolean) => ({
  analise_id: "an_123", modelo: "painel", versao_modelo: "painel-2.1.0", pedir_nova_foto: false, descricao_visual: null, estado_descricao: "nao_solicitada",
  avaliacoes: TIPOS.map((t) => avaliacao(t, flag && t === "componentes_expostos" ? "conferir" : t === "bloqueio_visivel" ? "informativo" : "sem_alerta", flag && t === "componentes_expostos" ? "exposto" : null)),
  achados: [],
})

describe("adaptador InteliPerm (servidor simulado)", () => {
  let server: Server, url = ""
  const seen: { auth?: string | undefined; path?: string | undefined; multipart: boolean }[] = []
  beforeAll(async () => {
    server = createServer((req: IncomingMessage, res) => {
      const chunks: Buffer[] = []
      req.on("data", (d: Buffer) => chunks.push(d))
      req.on("end", () => {
        const data = Buffer.concat(chunks).toString("latin1")
        seen.push({ auth: req.headers.authorization, path: req.url, multipart: /name="foto"/.test(data) })
        const json = (status: number, o: unknown) => { res.writeHead(status, { "content-type": "application/json" }); res.end(JSON.stringify(o)) }
        if (req.url === "/v2/readyz") return json(200, { situacao: "pronto", modelo: "painel", versao_modelo: "painel-2.1.0", verificacoes: TIPOS, descricao_disponivel: false })
        if (req.headers.authorization !== `Bearer ${FAKE_TOKEN}`) return json(401, { detail: "no" })
        const sc = /FAKE:([a-z_]+)/.exec(data)?.[1] ?? "ok"
        if (sc === "indisponivel") return json(503, { detail: "busy" })
        if (sc === "recusada") return json(413, { detail: "big" })
        if (sc === "invalida") { res.writeHead(200); return res.end("<html>nao e json") }
        if (sc === "redireciona") { res.writeHead(302, { location: "http://127.0.0.1:1/x" }); return res.end() }
        if (sc === "grande") { res.writeHead(200); return res.end("x".repeat(2 * 1024 * 1024)) }
        if (sc === "lenta") return // não responde
        json(200, body(sc === "conferir"))
      })
    })
    await new Promise<void>((r) => server.listen(0, "127.0.0.1", r))
    url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  })
  afterAll(() => new Promise<void>((r) => server.close(() => r())))
  const make = (over: { token?: () => string | null; timeoutMs?: number } = {}) => createInteliperm({ baseUrl: url, token: () => FAKE_TOKEN, ...over })
  const img = (s: string) => Buffer.from(`FAKE:${s} bytes`)

  describeProviderConformance("inteliperm", {
    provider: () => make(),
    secrets: [FAKE_TOKEN],
    arrange: { ok: () => img("ok"), withFindings: () => img("conferir"), unavailable: () => img("indisponivel"), refused: () => img("recusada"), invalid: () => img("invalida") },
  })
  describeProviderConformance("fake", {
    provider: () => createFake(),
    arrange: { ok: () => img("sem_alerta"), withFindings: () => img("conferir"), unavailable: () => img("indisponivel"), refused: () => img("recusada"), invalid: () => img("resposta_invalida") },
  })

  it("envia o token só no cabeçalho, em multipart no campo foto, na rota do fornecedor", async () => {
    seen.length = 0
    await make().analyze({ image: img("ok"), mime: "image/jpeg", analysisKey: "painel_eletrico" })
    expect(seen).toEqual([{ auth: `Bearer ${FAKE_TOKEN}`, path: "/v2/analises", multipart: true }])
  })
  it("aceita o valor do cabeçalho do kit (\"Bearer …\") sem duplicar o prefixo", async () => {
    seen.length = 0
    await make({ token: () => `  Bearer ${FAKE_TOKEN}\n` }).analyze({ image: img("ok"), mime: "image/jpeg", analysisKey: "painel_eletrico" })
    expect(seen[0]!.auth).toBe(`Bearer ${FAKE_TOKEN}`)
  })
  it("sem credencial não chama o fornecedor; credencial recusada vira desligada", async () => {
    seen.length = 0
    await expect(make({ token: () => null }).analyze({ image: img("ok"), mime: "image/jpeg", analysisKey: "painel_eletrico" })).rejects.toMatchObject({ code: "desligada" })
    expect(seen).toHaveLength(0)
    await expect(make({ token: () => "outro" }).analyze({ image: img("ok"), mime: "image/jpeg", analysisKey: "painel_eletrico" })).rejects.toMatchObject({ code: "desligada" })
  })
  it("não segue redirecionamento, limita a resposta e respeita o prazo", async () => {
    await expect(make().analyze({ image: img("redireciona"), mime: "image/jpeg", analysisKey: "painel_eletrico" })).rejects.toMatchObject({ code: "indisponivel" })
    await expect(make().analyze({ image: img("grande"), mime: "image/jpeg", analysisKey: "painel_eletrico" })).rejects.toMatchObject({ code: "resposta_invalida" })
    const t0 = Date.now()
    await expect(make({ timeoutMs: 150 }).analyze({ image: img("lenta"), mime: "image/jpeg", analysisKey: "painel_eletrico" })).rejects.toMatchObject({ code: "tempo_esgotado" })
    expect(Date.now() - t0).toBeLessThan(2000)
  })
  it("rede fora do ar vira indisponivel", async () => {
    const p = createInteliperm({ baseUrl: "http://127.0.0.1:1", token: () => FAKE_TOKEN })
    await expect(p.analyze({ image: img("ok"), mime: "image/jpeg", analysisKey: "painel_eletrico" })).rejects.toMatchObject({ code: "indisponivel" })
    await expect(p.ready()).rejects.toBeInstanceOf(ProviderError)
  })
  it("tradução: classe desconhecida ganha rótulo genérico; verificação desconhecida é ignorada; estado desconhecido é inválido", () => {
    const raw = { ...body(false), avaliacoes: [avaliacao("componentes_expostos", "conferir", "classe_nova"), avaliacao("coisa_nova", "conferir")] }
    const r = translateInteliperm(raw, "painel_eletrico", "X")
    expect(r.evaluations).toEqual([{ key: "componentes_expostos", state: "conferir", label: "Componentes expostos", classKey: "classe_nova", classLabel: "Classe: classe_nova" }])
    expect(() => translateInteliperm({ ...raw, avaliacoes: [avaliacao("componentes_expostos", "talvez")] }, "painel_eletrico", "X")).toThrow(ProviderError)
    expect(() => translateInteliperm({ ...raw, avaliacoes: [avaliacao("coisa_nova", "conferir")] }, "painel_eletrico", "X")).toThrow(ProviderError)
  })
})

describe("registro de provedores e disjuntor", () => {
  const cfg = (provider: string) => ({ provider, url: "http://x", token: () => null, timeoutMs: 1000, hasToken: () => false })
  it("none desliga; fake e inteliperm existem; desconhecido é erro de configuração", () => {
    expect(createProvider(cfg("none"))).toBeNull()
    expect(createProvider(cfg("fake"))?.key).toBe("fake")
    expect(createProvider(cfg("inteliperm"))?.key).toBe("inteliperm")
    expect(() => createProvider(cfg("outro"))).toThrow(/desconhecido/)
    expect(() => createProvider({ ...cfg("inteliperm"), url: null })).toThrow(/PTW_VISAO_URL/)
  })
  it("abre após 5 falhas seguidas, recusa por 60 s e deixa passar uma tentativa depois", () => {
    let now = 0
    const b = new Breaker(5, 60_000, () => now)
    for (let i = 0; i < 4; i++) { b.failure(); expect(b.allow()).toBe(true) }
    b.failure()
    expect(b.allow()).toBe(false)
    now = 59_999
    expect(b.allow()).toBe(false)
    now = 60_000
    expect(b.allow()).toBe(true)
    b.failure() // a tentativa falhou: abre de novo
    expect(b.allow()).toBe(false)
    now = 120_000
    expect(b.allow()).toBe(true)
    b.success()
    for (let i = 0; i < 4; i++) b.failure()
    expect(b.allow()).toBe(true)
  })
})

describe("fake · cenário padrão (testes manuais pelo app)", () => {
  it("sem marcador usa o cenário padrão; marcador continua mandando; cenário desconhecido vira sem_alerta", async () => {
    const img = (txt: string) => new Uint8Array(Buffer.from(txt))
    const p = createFake({ defaultScenario: "conferir" })
    const r = await p.analyze({ image: img("jpeg sem marcador"), mime: "image/jpeg", analysisKey: "painel_eletrico" })
    expect(r.result.evaluations.some((e) => e.state === "conferir")).toBe(true)
    const m = await p.analyze({ image: img("FAKE:sem_alerta"), mime: "image/jpeg", analysisKey: "painel_eletrico" })
    expect(m.result.evaluations.some((e) => e.state === "conferir")).toBe(false)
    const x = await createFake({ defaultScenario: "nada" }).analyze({ image: img("x"), mime: "image/jpeg", analysisKey: "painel_eletrico" })
    expect(x.result.evaluations.some((e) => e.state === "conferir")).toBe(false)
  })
})

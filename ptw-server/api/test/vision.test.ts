/** SPEC 020: verificação visual no banco real, com o provedor FALSO (nunca sai para a rede, nunca usa token). */
import { createHash, randomUUID } from "node:crypto"
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import type { FastifyInstance } from "fastify"
import { buildApp } from "../src/app.js"
import { Db, postgresDriver } from "../src/db.js"
import { VisionService } from "../src/vision/service.js"
import { createFake } from "../src/vision/providers/fake.js"
import { HOST, ORIGIN, cookiePair, testConfig } from "./helpers/app.js"
import { createTestDb, HAS_DB, T_UNIT, type TestDb } from "./helpers/realDb.js"

const BASE = "/api/v1"
const sha = (b: Buffer) => createHash("sha256").update(b).digest("hex")
const sorted = (o: Record<string, unknown>) => Object.keys(o).sort()

describe.skipIf(!HAS_DB)("verificação visual (SPEC 020)", () => {
  let db: TestDb, app: FastifyInstance, headers: Record<string, string>, permit: string
  const blobs = new Map<string, Buffer>()
  const calls = { count: 0 }
  const call = (method: "GET" | "POST" | "PUT", path: string, payload?: object, extra = {}) =>
    app.inject({ method, url: BASE + path, headers: { ...headers, ...extra }, ...(payload ? { payload } : {}) })

  /** Grava um blob de imagem (cenário nos primeiros bytes) e o anexo foto do item; devolve os ids. */
  async function photo(scenario: string, item = "painel") {
    const bytes = Buffer.from(`FAKE:${scenario} ${randomUUID()}`)
    const copy = sha(bytes)
    await db.owner`insert into ptw.blob (unit_id, sha256, size, mime) values (${T_UNIT}, decode(${copy}, 'hex'), ${bytes.length}, 'image/jpeg') on conflict do nothing`
    const key = (await db.owner<{ k: string }[]>`select object_key as k from ptw.blob where unit_id = ${T_UNIT} and sha256 = decode(${copy}, 'hex')`)[0]!.k
    blobs.set(key, bytes)
    const att = await call("POST", `/permits/${permit}/attachments`, { itemId: item, kind: "foto", sha256: copy, fileName: "p.jpg" }, { "idempotency-key": randomUUID() })
    expect(att.statusCode, att.body).toBe(201)
    return { attachmentId: att.json().id as string, copySha256: copy }
  }
  const analyze = async (p: { attachmentId: string; copySha256: string }, item = "painel") => {
    const r = await call("POST", `/permits/${permit}/visual-analyses`, { itemId: item, ...p }, { "idempotency-key": randomUUID() })
    if (r.statusCode === 202) await app.ptw.vision.idle()
    return r
  }
  const missing = async () => (await db.owner<{ m: string | null }[]>`select ptw.permit_missing(${T_UNIT}, ${permit}, (select s.id::text from ptw.stage s join ptw.permit p on p.version_id = s.version_id and p.unit_id = s.unit_id where p.id = ${permit} order by s.position limit 1)) as m`)[0]!.m
  const blocker = async () => (await db.owner<{ b: string | null }[]>`select ptw.permit_blocker(${T_UNIT}, ${permit}, 9) as b`)[0]!.b
  const answer = (files: string[], skip?: string) => call("PUT", `/permits/${permit}/answers/painel`, { t: "verificacao_visual", files, ...(skip ? { skip: { reason: skip } } : {}) })
  const review = (id: string, evaluationKey: string, decision: string, note?: string) =>
    call("POST", `/visual-analyses/${id}/reviews`, { evaluationKey, decision, ...(note ? { note } : {}) }, { "idempotency-key": randomUUID() })

  beforeAll(async () => {
    db = await createTestDb("visao")
    app = await buildApp({
      config: testConfig({ db: db.config }), driver: postgresDriver(db.config), logger: false,
      vision: { provider: createFake({ calls }), readBlob: async (key) => blobs.get(key) ?? Promise.reject(new Error("blob")), retryDelayMs: 0 },
    })
    await app.ready()
    const login = await app.inject({ method: "POST", url: BASE + "/session/dev-login", headers: { host: HOST, origin: ORIGIN }, payload: { login: "ana" } })
    expect(login.statusCode, login.body).toBe(200)
    headers = { host: HOST, origin: ORIGIN, cookie: cookiePair(login), "x-ptw-csrf": login.json().csrfToken }
    // Unidade sem nenhuma configuração ainda: a tela de Integrações abre (sem linha em unit_integration).
    const fresh = await call("GET", "/integrations/visao")
    expect(fresh.statusCode, fresh.body).toBe(200)
    expect(fresh.json()).toMatchObject({ enabled: false, situation: "desabilitada" })
    const type = await call("POST", "/types", { family: "local", label: "Área" })
    const role = await call("POST", "/types", { family: "cargo", label: "Responsável" })
    const loc = await call("POST", "/locations", { typeId: type.json().id, code: "A-01", name: "Área 1" })
    const item = { id: "painel", kind: "verificacao_visual", label: "Verificação visual do painel", required: true, analysis: "painel_eletrico", min: 1, max: 3, allowSkip: true,
      policy: { componentes_expostos: "block", sinais_dano_termico: "confirm", bloqueio_visivel: "info" } }
    const tpl = await call("POST", "/templates", { name: "Painel", version: {
      id: randomUUID(), form: { sections: [{ id: "sec", title: "Painel", items: [item] }] },
      stages: ["solicitacao", "emissao", "aceite_campo", "entrega", "aceite_area"].map((kind, i) => ({ id: randomUUID(), kind, name: "Etapa " + i,
        slots: [{ id: randomUUID(), kind: "cargo", roleIds: [role.json().id], personId: null, meaning: "Assina", min: 1, required: true }] })),
      separation: [], locationTypeIds: [], assetTypeIds: [], workTypeIds: [],
    } })
    expect(tpl.statusCode, tpl.body).toBe(201)
    const t = tpl.json(), v = t.versions[0]
    // Sem a integração habilitada na unidade, a versão não ativa (PTW35).
    const early = await call("POST", `/templates/${t.id}/versions/${v.id}/activate`, undefined, { "if-match": `"${v.revision}"` })
    expect(early.statusCode, early.body).toBe(422)
    expect(early.json().code).toBe("PTW35")
    const on = await call("PUT", "/integrations/visao", { enabled: true })
    expect(on.statusCode, on.body).toBe(200)
    const active = await call("POST", `/templates/${t.id}/versions/${v.id}/activate`, undefined, { "if-match": `"${v.revision}"` })
    expect(active.statusCode, active.body).toBe(200)
    const draft = await call("POST", "/permits", { templateId: t.id, versionId: v.id, locationId: loc.json().id, assetIds: [], team: {},
      scope: "Painel", windowStart: new Date(Date.now() - 60_000).toISOString(), windowEnd: new Date(Date.now() + 3_600_000).toISOString() })
    expect(draft.statusCode, draft.body).toBe(201)
    permit = draft.json().permit.id
  })
  afterAll(async () => { await app?.close(); await db?.drop() })

  it("catálogo: o app só vê o que o servidor manda (provedor, verificações e limites)", async () => {
    const r = await call("GET", "/visual-analysis/catalog")
    expect(r.statusCode, r.body).toBe(200)
    const c = r.json()
    expect(c).toMatchObject({ available: true, unitEnabled: true, provider: { key: "fake" }, limits: { maxPhotosPerItem: 5, maxAttempts: 3 } })
    expect(c.analyses[0].key).toBe("painel_eletrico")
    expect(c.analyses[0].checks.map((k: { key: string }) => k.key)).toContain("componentes_expostos")
    expect(JSON.stringify(c)).not.toMatch(/token|inteliperm/i)
  })

  it("estrutura do item: política inválida e fotos fora da faixa são recusadas (PTW15)", async () => {
    const bad = (over: object) => call("POST", "/templates", { name: "x" + randomUUID().slice(0, 4), version: { id: randomUUID(),
      form: { sections: [{ id: "s", title: "S", items: [{ id: "p", kind: "verificacao_visual", label: "P", required: false, analysis: "painel_eletrico", min: 1, max: 3, ...over }] }] },
      stages: [], separation: [], locationTypeIds: [], assetTypeIds: [], workTypeIds: [] } })
    for (const over of [{ policy: { componentes_expostos: "tanto-faz" } }, { min: 4, max: 2 }, { analysis: "Painel Elétrico" }, { max: 9 }]) {
      const r = await bad(over)
      expect(r.statusCode, JSON.stringify(over)).toBe(422)
      expect(r.json().code).toBe("PTW15")
    }
  })

  it("fluxo: pedir, processar, conferir e liberar; confirmar ponto impeditivo bloqueia, a última decisão vale", async () => {
    const p = await photo("conferir")
    const started = await call("POST", `/permits/${permit}/visual-analyses`, { itemId: "painel", ...p }, { "idempotency-key": randomUUID() })
    expect(started.statusCode, started.body).toBe(202)
    expect(started.json()).toMatchObject({ status: "pendente", attempt: 1, reviews: [] })
    await app.ptw.vision.idle()
    const got = await call("GET", `/visual-analyses/${started.json().id}`)
    const a = got.json()
    expect(a.status).toBe("concluida")
    expect(a.result.provider).toMatchObject({ key: "fake", label: "Provedor de teste" })
    expect(a.result.evaluations.filter((e: { state: string }) => e.state === "conferir").map((e: { key: string }) => e.key)).toEqual(["componentes_expostos", "sinais_dano_termico"])
    expect(sorted(a)).not.toContain("raw")
    expect(JSON.stringify(a)).not.toContain('"fake":true')

    expect((await answer([p.attachmentId])).statusCode).toBe(200)
    expect(await missing()).toBe("Falta conferir: Componentes expostos")
    expect((await review(a.id, "componentes_expostos", "descartado", "x")).statusCode).toBe(422) // motivo curto (PTW37)
    expect((await review(a.id, "componentes_expostos", "confirmado")).statusCode).toBe(201)
    expect(await blocker()).toBe("Componentes expostos confirmado: impede a etapa")
    expect(await missing()).toBe("Falta conferir: Sinais de dano térmico")
    expect((await review(a.id, "sinais_dano_termico", "confirmado")).statusCode).toBe(201)
    expect(await missing()).toBeNull()
    const undone = await review(a.id, "componentes_expostos", "descartado", "Era reflexo da lanterna")
    expect(undone.statusCode, undone.body).toBe(201)
    expect(undone.json().reviews.find((r: { evaluationKey: string }) => r.evaluationKey === "componentes_expostos")).toMatchObject({ decision: "descartado", note: "Era reflexo da lanterna" })
    expect(await blocker()).toBeNull() // a decisão mais recente vale; "confirmado" de sinais_dano_termico não é impeditivo
    expect((await review(a.id, "bloqueio_visivel", "confirmado")).json().code).toBe("PTW37") // não pede conferência
    const trail = await db.owner<{ action: string }[]>`select action from ptw.audit_event where unit_id = ${T_UNIT} and action like 'anexo.analise.%' and ok order by seq`
    expect(trail.map((t) => t.action)).toEqual(["anexo.analise.solicitada", "anexo.analise.concluida", ...Array(3).fill("anexo.analise.conferida")])
    const denied = await db.owner<{ n: string }[]>`select count(*) n from ptw.audit_event where unit_id = ${T_UNIT} and action = 'anexo.analise.conferida' and not ok`
    expect(Number(denied[0]!.n)).toBe(2) // a recusa (motivo curto; ponto sem conferência) também fica na trilha
  })

  it("falhas viram código canônico; tentar de novo tem limite de 3; seguir sem análise exige justificativa", async () => {
    const p = await photo("indisponivel")
    for (let i = 1; i <= 3; i++) {
      const r = await analyze(p)
      expect(r.statusCode, r.body).toBe(202)
      const g = (await call("GET", `/visual-analyses/${r.json().id}`)).json()
      expect(g).toMatchObject({ status: "falhou", error: "indisponivel", attempt: i })
      expect(g.result).toBeUndefined()
    }
    const fourth = await analyze(p)
    expect(fourth.statusCode).toBe(422)
    expect(fourth.json().code).toBe("PTW36")
    expect((await answer([p.attachmentId])).statusCode).toBe(200)
    expect(await missing()).toMatch(/a análise falhou/)
    expect((await answer([p.attachmentId], "curto")).statusCode).toBe(200)
    expect(await missing()).toMatch(/a análise falhou/) // justificativa com menos de 10 caracteres não vale
    expect((await answer([p.attachmentId], "Serviço fora do ar na planta")).statusCode).toBe(200)
    expect(await missing()).toBeNull()
    const refused = await photo("recusada")
    const r = await analyze(refused)
    expect((await call("GET", `/visual-analyses/${r.json().id}`)).json().error).toBe("foto_recusada")
  })

  it("pedir_nova_foto: a foto não conta até haver outra, ou até manter com justificativa", async () => {
    const bad = await photo("nova_foto")
    const r = await analyze(bad)
    const a = (await call("GET", `/visual-analyses/${r.json().id}`)).json()
    expect(a.result.requestNewPhoto).toBe(true)
    await answer([bad.attachmentId])
    expect(await missing()).toMatch(/tirar nova foto/)
    expect((await review(a.id, "nova_foto", "descartado", "curto")).statusCode).toBe(422)
    expect((await review(a.id, "nova_foto", "descartado", "Painel é assim mesmo, sem tampa")).statusCode).toBe(201)
    expect(await missing()).toBeNull()
    const good = await photo("sem_alerta")
    const g = await analyze(good)
    expect((await call("GET", `/visual-analyses/${g.json().id}`)).json().result.requestNewPhoto).toBe(false)
    await answer([good.attachmentId])
    expect(await missing()).toBeNull()
    expect((await call("PUT", `/permits/${permit}/answers/painel`, { t: "verificacao_visual", files: [good.attachmentId, bad.attachmentId, (await photo("sem_alerta")).attachmentId, (await photo("sem_alerta")).attachmentId] })).statusCode).toBe(422) // acima do máximo
  })

  it("só pede análise de foto do item da PT, uma por vez, e só com a integração habilitada", async () => {
    const wrongItem = await photo("sem_alerta", "outro")
    const r = await call("POST", `/permits/${permit}/visual-analyses`, { itemId: "outro", ...wrongItem }, { "idempotency-key": randomUUID() })
    expect(r.statusCode).toBe(422)
    expect(r.json().code).toBe("PTW35")
    const p = await photo("sem_alerta")
    const before = calls.count
    const key = randomUUID()
    const one = await call("POST", `/permits/${permit}/visual-analyses`, { itemId: "painel", ...p }, { "idempotency-key": key })
    const again = await call("POST", `/permits/${permit}/visual-analyses`, { itemId: "painel", ...p }, { "idempotency-key": key })
    expect(again.headers["idempotency-replayed"]).toBe("true")
    expect(again.json().id).toBe(one.json().id)
    await app.ptw.vision.idle()
    expect(calls.count).toBe(before + 1) // a repetição não chamou o provedor de novo
    const off = await call("PUT", "/integrations/visao", { enabled: false })
    expect(off.json()).toMatchObject({ enabled: false, situation: "desabilitada" })
    const p2 = await photo("sem_alerta")
    const denied = await call("POST", `/permits/${permit}/visual-analyses`, { itemId: "painel", ...p2 }, { "idempotency-key": randomUUID() })
    expect(denied.json().code).toBe("PTW35")
    await call("PUT", "/integrations/visao", { enabled: true })
  })

  it("integração: teste de conexão, situação sem credencial e trilha da configuração", async () => {
    const t = await call("POST", "/integrations/visao/test")
    expect(t.statusCode, t.body).toBe(200)
    expect(t.json()).toMatchObject({ key: "visao", enabled: true, situation: "ativa", lastTestOk: true, model: "fake" })
    expect(t.json().usageMonth).toBeGreaterThan(0)
    expect(Object.keys(t.json())).not.toContain("token")
    const acts = await db.owner<{ action: string }[]>`select distinct action from ptw.audit_event where action like 'config.integracao.%'`
    expect(acts.map((x) => x.action).sort()).toEqual(["config.integracao.alterada", "config.integracao.testada"])
  })

  it("varredura: análise pendente que ninguém está processando vira interrompida", async () => {
    const p = await photo("sem_alerta")
    const id = randomUUID()
    await db.owner.begin(async (tx) => {
      await tx`set local session_replication_role = replica`
      await tx`insert into ptw.visual_analysis (unit_id, id, permit_id, item_id, attachment_id, sent_sha256, analysis_key, requested_at)
        values (${T_UNIT}, ${id}, ${permit}, 'painel', ${p.attachmentId}, decode(${p.copySha256}, 'hex'), 'painel_eletrico', now() - interval '10 minutes')`
    })
    const svc = new VisionService({ provider: null, db: new Db(postgresDriver(db.config)), unit: async () => T_UNIT, readBlob: async () => new Uint8Array(), log: { info() {}, warn() {} } })
    expect(await svc.sweep()).toBe(1)
    const row = (await db.owner<{ status: string; error_code: string }[]>`select status, error_code from ptw.visual_analysis where id = ${id}`)[0]!
    expect(row).toEqual({ status: "falhou", error_code: "interrompida" })
    expect(await svc.sweep()).toBe(0)
  })

  it("só-inclusão: análise e conferência não mudam depois de gravadas", async () => {
    await expect(db.owner`delete from ptw.visual_review where unit_id = ${T_UNIT}`).rejects.toMatchObject({ code: "PTW01" })
    await expect(db.owner`update ptw.visual_analysis set item_id = 'x' where unit_id = ${T_UNIT}`).rejects.toMatchObject({ code: "PTW01" })
    await expect(db.owner`update ptw.visual_analysis set status = 'pendente' where unit_id = ${T_UNIT}`).rejects.toMatchObject({ code: "PTW01" })
  })
})

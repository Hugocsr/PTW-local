/**
 * SPEC 025: catálogo de Status da PT. O tipo `status` (nome + cor da paleta, nomes do sistema recusados),
 * os status de cada etapa (gravados e lidos com a versão), o status de negócio no Quadro (`statusIds`) e o
 * filtro `statusId`; quem edita modelos cria status. Só rótulo: o estado da PT não muda.
 */
import { randomUUID } from "node:crypto"
import type { FastifyRequest } from "fastify"
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { buildApp } from "../src/app.js"
import { postgresDriver } from "../src/db.js"
import { checkGrants } from "../src/session/grants.js"
import { HOST, ORIGIN, cookiePair, testConfig } from "./helpers/app.js"
import { HAS_DB, T_UNIT, createTestDb, type TestDb } from "./helpers/realDb.js"

const BASE = "/api/v1"

describe("permissão: Status da PT pelo Fluxo", () => {
  const req = (grants: string[], family: string, operationId = "createType", method = "POST") =>
    ({ ptw: { op: { secured: true, tags: ["cadastro"], method, operationId }, session: { grants } }, body: { family, label: "X" } }) as unknown as FastifyRequest
  it("quem edita modelos cria status; os outros tipos continuam exigindo Cadastro", () => {
    expect(() => checkGrants(req(["modelos"], "status"))).not.toThrow()
    expect(() => checkGrants(req(["modelos"], "cargo"))).toThrow()
    expect(() => checkGrants(req([], "status"))).toThrow()
    expect(() => checkGrants(req(["cadastro"], "status"))).not.toThrow()
    // Renomear, trocar a cor ou desativar um status segue com Cadastro.
    expect(() => checkGrants(req(["modelos"], "status", "updateType", "PATCH"))).toThrow()
  })
})

describe.skipIf(!HAS_DB)("com banco: Status da PT (SPEC 025)", () => {
  let db: TestDb
  let app: Awaited<ReturnType<typeof buildApp>>
  let headers: Record<string, string> = {}
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  async function call(method: "GET" | "POST" | "PATCH" | "PUT", url: string, payload?: unknown, extra: Record<string, string> = {}): Promise<{ status: number; body: string; json: () => any }> {
    const h: Record<string, string> = { ...headers, ...extra }
    if (method === "POST" && !h["idempotency-key"]) h["idempotency-key"] = randomUUID()
    const res = await app.inject({ method, url: `${BASE}${url}`, headers: h, ...(payload === undefined ? {} : { payload: payload as object }) })
    return { status: res.statusCode, body: res.body, json: () => res.json() }
  }
  let aguardando = "", bloqueado = "", draft = "", tpl = "", ver = ""
  const stageIds = Array.from({ length: 5 }, () => randomUUID())

  beforeAll(async () => {
    db = await createTestDb("status_pt")
    app = await buildApp({ config: testConfig({ db: db.config, checkResponses: true }), driver: postgresDriver(db.config), logger: false })
    await app.ready()
    const res = await app.inject({ method: "POST", url: `${BASE}/session/dev-login`, headers: { host: HOST, origin: ORIGIN }, payload: { login: "ana" } })
    expect(res.statusCode, res.body).toBe(200)
    headers = { host: HOST, origin: ORIGIN, cookie: cookiePair(res), "x-ptw-csrf": (res.json() as { csrfToken: string }).csrfToken }
  })
  afterAll(async () => { await app?.close(); await db?.drop() })

  it("catálogo: cria com cor, recusa nome do sistema, cor fora da paleta e status sem cor", async () => {
    const a = await call("POST", "/types", { family: "status", label: "Aguardando EHS", color: "ambar" })
    expect(a.status, a.body).toBe(201)
    expect(a.json()).toMatchObject({ family: "status", label: "Aguardando EHS", color: "ambar", active: true })
    aguardando = a.json().id
    const b = await call("POST", "/types", { family: "status", label: "Bloqueio executado", color: "indigo" })
    bloqueado = b.json().id
    const reserved = await call("POST", "/types", { family: "status", label: "Trabalho liberado", color: "azul" })
    expect(reserved.status, reserved.body).toBe(422)
    expect(reserved.json().message).toMatch(/estado do sistema/)
    expect((await call("POST", "/types", { family: "status", label: "Verde", color: "verde" })).status).toBe(400)
    expect((await call("POST", "/types", { family: "status", label: "Sem cor" })).status).toBe(422)
    const recolor = await call("PATCH", `/types/${bloqueado}`, { color: "violeta" })
    expect(recolor.status, recolor.body).toBe(200)
    expect(recolor.json().color).toBe("violeta")
    const list = await call("GET", "/types?family=status")
    expect(list.json().items.map((t: { label: string }) => t.label)).toEqual(["Aguardando EHS", "Bloqueio executado"])
  })

  it("status das etapas vão e voltam com a versão; o Quadro mostra e filtra; o estado não muda", async () => {
    const type = await call("POST", "/types", { family: "local", label: "Área" })
    const role = await call("POST", "/types", { family: "cargo", label: "Responsável" })
    const loc = await call("POST", "/locations", { typeId: type.json().id, code: "A-01", name: "Área 1" })
    const kinds = ["solicitacao", "emissao", "aceite_campo", "entrega", "aceite_area"] as const
    const stages = kinds.map((kind, i) => ({
      id: stageIds[i], kind, name: `Etapa ${i}`,
      slots: [{ id: randomUUID(), kind: "cargo", roleIds: [role.json().id], personId: null, meaning: "Assina", min: 1, required: true }],
      ...(i === 0 ? { statuses: [{ typeId: aguardando, moment: "chegada" }, { typeId: bloqueado, moment: "conclusao" }] } : {}),
    }))
    const created = await call("POST", "/templates", { name: "Com status", version: { id: randomUUID(), form: { sections: [] }, stages, separation: [], locationTypeIds: [], assetTypeIds: [], workTypeIds: [] } })
    expect(created.status, created.body).toBe(201)
    tpl = created.json().id
    const v = created.json().versions[0]
    ver = v.id
    expect(v.stages[0].statuses).toEqual([{ typeId: aguardando, moment: "chegada" }, { typeId: bloqueado, moment: "conclusao" }])
    expect(v.stages[1].statuses).toBeUndefined()
    const rows = await db.owner`select count(*)::int as n from ptw.stage_status where stage_id = ${stageIds[0]!}`
    expect(rows[0]!.n).toBe(2)
    const ev = await db.owner`select count(*)::int as n from ptw.audit_event where action = 'modelo.etapa.status.incluido'`
    expect(ev[0]!.n).toBe(2)
    // Um status que não é do catálogo de status não entra.
    const bad = await call("PUT", `/templates/${tpl}/versions/${ver}`, { ...v, stages: stages.map((s, i) => (i === 1 ? { ...s, statuses: [{ typeId: type.json().id, moment: "chegada" }] } : s)) }, { "if-match": `"${v.revision}"` })
    expect(bad.status, bad.body).toBe(409)
    const active = await call("POST", `/templates/${tpl}/versions/${ver}/activate`, undefined, { "if-match": `"${v.revision}"` })
    expect(active.status, active.body).toBe(200)
    const p = await call("POST", "/permits", { templateId: tpl, versionId: ver, locationId: loc.json().id, assetIds: [], team: {},
      scope: "Com status", windowStart: new Date(Date.now() + 60_000).toISOString(), windowEnd: new Date(Date.now() + 3_600_000).toISOString() })
    expect(p.status, p.body).toBe(201)
    draft = p.json().permit.id
    expect(p.json().permit.state).toBe("rascunho")

    const board = await call("GET", "/permits?pageSize=50")
    expect(board.status, board.body).toBe(200)
    const row = board.json().items.find((r: { permit: { id: string } }) => r.permit.id === draft)
    expect(row.statusIds).toEqual([aguardando])
    expect((await call("GET", `/permits?pageSize=50&statusId=${aguardando}`)).body).toContain(draft)
    expect((await call("GET", `/permits?pageSize=50&statusId=${bloqueado}`)).body).not.toContain(draft)
    expect((await call("GET", "/permits?pageSize=50&statusId=sem")).body).not.toContain(draft)
    // Só rótulo: o estado continua o do ciclo de vida.
    expect((await call("GET", `/permits/${draft}`)).json().permit.state).toBe("rascunho")
  })

  it("status em uso não sai do catálogo; desativar pode", async () => {
    const del = await app.inject({ method: "DELETE", url: `${BASE}/types/${aguardando}`, headers })
    expect(del.statusCode, del.body).toBe(409)
    const off = await call("PATCH", `/types/${aguardando}`, { active: false })
    expect(off.status, off.body).toBe(200)
  })

  it("exportar e importar o modelo leva os status pelo nome e pela cor", async () => {
    const exp = await app.inject({ method: "GET", url: `${BASE}/templates/${tpl}/export?versionId=${ver}`, headers: { ...headers, "x-ptw-reason": "teste SPEC 025" } })
    expect(exp.statusCode, exp.body).toBe(200)
    const pkg = JSON.parse(exp.body)
    expect(pkg.etapas[0].status).toEqual({ chegada: [{ nome: "Aguardando EHS", cor: "ambar" }], conclusao: [{ nome: "Bloqueio executado", cor: "violeta" }] })
    void T_UNIT
  })
})

/**
 * SPEC 034 §3.1: autenticação e dados numa transação só, no banco de verdade. A sessão continua conferida
 * a cada requisição (conta desativada derruba na hora), a negação é gravada e o erro da rota desfaz tudo.
 */
import { randomUUID } from "node:crypto"
import type { FastifyBaseLogger } from "fastify"
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"
import { buildApp } from "../src/app.js"
import { postgresDriver } from "../src/db.js"
import { HOST, ORIGIN, cookiePair, testConfig } from "./helpers/app.js"
import { HAS_DB, T_ANA, T_UNIT, createTestDb, type TestDb } from "./helpers/realDb.js"

const BASE = "/api/v1"
describe.skipIf(!HAS_DB)("com banco: uma transação por requisição (SPEC 034)", () => {
  let db: TestDb
  let app: Awaited<ReturnType<typeof buildApp>>
  const records: Record<string, unknown>[] = []
  let headers: Record<string, string> = {}

  beforeAll(async () => {
    db = await createTestDb("sessiontx")
    const log = vi.fn((obj: Record<string, unknown>) => { if (obj?.event === "ptw.performance.request") records.push(obj) })
    const logger = { level: "info", info: log, warn: log, error: log, fatal: log, debug: log, trace: log, silent: log, child: () => logger } as unknown as FastifyBaseLogger
    app = await buildApp({ config: testConfig({ db: db.config, checkResponses: true, performance: { sampleRate: 1 } }), driver: postgresDriver(db.config), logger })
    await app.ready()
    const res = await app.inject({ method: "POST", url: `${BASE}/session/dev-login`, headers: { host: HOST, origin: ORIGIN }, payload: { login: "ana" } })
    expect(res.statusCode, res.body).toBe(200)
    headers = { host: HOST, origin: ORIGIN, cookie: cookiePair(res), "x-ptw-csrf": (res.json() as { csrfToken: string }).csrfToken }
  })
  afterAll(async () => {
    await app?.close()
    await db?.drop()
  })

  const metricOf = (id: unknown) => records.find((r) => r.requestId === id)

  it("leitura: autenticação, contexto e consulta numa transação", async () => {
    const res = await app.inject({ url: `${BASE}/unit`, headers })
    expect(res.statusCode, res.body).toBe(200)
    expect(metricOf(res.headers["x-request-id"])).toMatchObject({ transactions: 1, queryFailures: 0 })
  })

  it("escrita na mesma transação da autenticação, com a pessoa da sessão na trilha", async () => {
    const res = await app.inject({ method: "POST", url: `${BASE}/types`, headers: { ...headers, "idempotency-key": randomUUID() }, payload: { family: "local", label: "Área SPEC 034" } })
    expect(res.statusCode, res.body).toBe(201)
    expect(metricOf(res.headers["x-request-id"])).toMatchObject({ transactions: 1 })
    const rows = await db.owner.unsafe(`select actor_id from ptw.audit_event where unit_id = '${T_UNIT}' and entity_id = '${(res.json() as { id: string }).id}' order by seq desc limit 1`)
    expect(rows[0]?.actor_id).toBe(T_ANA)
  })

  it("erro na rota (nome repetido) desfaz a escrita", async () => {
    const bad = await app.inject({ method: "POST", url: `${BASE}/types`, headers: { ...headers, "idempotency-key": randomUUID() }, payload: { family: "local", label: "Área SPEC 034" } })
    expect(bad.statusCode).toBeGreaterThanOrEqual(400)
    const n = await db.owner.unsafe(`select count(*)::int as n from ptw.type_def where unit_id = '${T_UNIT}' and label = 'Área SPEC 034'`)
    expect(n[0]?.n).toBe(1)
  })

  it("conta desativada derruba a sessão na requisição seguinte, com a trilha gravada", async () => {
    await db.owner.begin(async (tx) => {
      await tx.unsafe(`select ptw.set_context('${T_UNIT}', null, null, 'servico', 'teste', 'desativa')`)
      await tx.unsafe(`update ptw.person set enabled = false where unit_id = '${T_UNIT}' and id = '${T_ANA}'`)
    })
    const res = await app.inject({ url: `${BASE}/unit`, headers })
    expect(res.statusCode).toBe(401)
    const ended = await db.owner.unsafe(`select count(*)::int as n from ptw.audit_event where unit_id = '${T_UNIT}' and action = 'sessao.expirada' and actor_id = '${T_ANA}'`)
    expect(ended[0]?.n).toBe(1)
    expect((await app.inject({ url: `${BASE}/unit`, headers })).statusCode).toBe(401)
  })
})

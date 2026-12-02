/**
 * SPEC 030: etapas livres depois da Emissão. O banco já anda por posição (a etapa atual é a primeira
 * com assinatura obrigatória pendente) e só muda o estado nas etapas com tipo: aqui, pela API e com o
 * PostgreSQL de verdade, sem nenhuma mudança no schema. A ativação recusa etapa livre depois da Entrega.
 */
import { randomUUID } from "node:crypto"
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { buildApp } from "../src/app.js"
import type { Schemas } from "../src/contract/types.js"
import { postgresDriver } from "../src/db.js"
import { HOST, ORIGIN, cookiePair, testConfig } from "./helpers/app.js"
import { HAS_DB, T_ANA, T_UNIT, createTestDb, type TestDb } from "./helpers/realDb.js"

const V1 = "/api/v1"

describe.skipIf(!HAS_DB)("com banco: etapas livres depois da Emissão (SPEC 030)", () => {
  let db: TestDb
  let app: Awaited<ReturnType<typeof buildApp>>
  const H = { host: HOST, origin: ORIGIN }
  const x = (n: number) => `00000000-0000-7000-8000-${n.toString(16).padStart(12, "0")}`
  const T = { local: x(0x7a1), ativo: x(0x7a2), sol: x(0x7a3), emi: x(0x7a4), exe: x(0x7a5) }
  const L1 = x(0x7b1)
  const A = [x(0x7c1), x(0x7c2)] as const
  const P = { carla: x(0x7d3), davi: x(0x7d4) }
  const TPLX = x(0x7e1), VERX = x(0x7e2)
  // Solicitação, Emissão, Preparação, Aceite no campo, Execução, Teste, Entrega, Aceite da área.
  const NAMES = ["Solicitação", "Emissão", "Preparação", "Aceite no campo", "Execução", "Teste", "Entrega", "Aceite da área"]
  const KINDS = ["solicitacao", "emissao", null, "aceite_campo", null, null, "entrega", "aceite_area"]
  const ROLES = [T.sol, T.emi, T.exe, T.exe, T.exe, T.emi, T.exe, T.emi]
  const ST = NAMES.map((_, i) => x(0x7f0 + i))
  const SL = NAMES.map((_, i) => x(0x800 + i))

  type Who = "ana" | "carla" | "davi"
  const sessions = new Map<Who, Record<string, string>>()
  async function as(who: Who) {
    const cached = sessions.get(who)
    if (cached) return cached
    const res = await app.inject({ method: "POST", url: `${V1}/session/dev-login`, headers: H, payload: { login: who } })
    expect(res.statusCode, res.body).toBe(200)
    const h = { ...H, cookie: cookiePair(res), "x-ptw-csrf": (res.json() as { csrfToken: string }).csrfToken }
    sessions.set(who, h)
    return h
  }
  type Detail = Schemas["PermitDetail"]
  async function call(who: Who, method: "GET" | "POST" | "PUT", url: string, payload?: unknown, extra: Record<string, string> = {}) {
    const h: Record<string, string> = { ...(await as(who)), ...extra }
    if (method === "POST" && !h["idempotency-key"]) h["idempotency-key"] = randomUUID()
    const res = await app.inject({ method, url: `${V1}${url}`, headers: h, ...(payload === undefined ? {} : { payload: payload as object }) })
    return { status: res.statusCode, body: res.body, json: () => res.json() as Detail & { code?: string; detail?: string; message?: string } }
  }
  const hours = (h: number) => new Date(Date.now() + h * 3_600_000).toISOString()
  const sign = (who: Who, d: Detail, i: number) => call(who, "POST", `/permits/${d.permit.id}/signatures`, { id: randomUUID(), slotId: SL[i], rev: d.permit.revision })

  beforeAll(async () => {
    db = await createTestDb("free_stages")
    await db.owner.begin(async (tx) => {
      await tx.unsafe(`select ptw.set_context('${T_UNIT}', null, null, 'servico', 'teste', 'semente-spec030')`)
      await tx.unsafe(`insert into ptw.type_def (unit_id, id, family, label) values
        ('${T_UNIT}', '${T.local}', 'local', 'Área'), ('${T_UNIT}', '${T.ativo}', 'ativo', 'Bomba'),
        ('${T_UNIT}', '${T.sol}', 'cargo', 'Solicitante'), ('${T_UNIT}', '${T.emi}', 'cargo', 'Emitente'), ('${T_UNIT}', '${T.exe}', 'cargo', 'Executante')`)
      await tx.unsafe(`insert into ptw.location (unit_id, id, type_id, code, name) values ('${T_UNIT}', '${L1}', '${T.local}', 'A-01', 'Área 1')`)
      await tx.unsafe(`insert into ptw.asset (unit_id, id, type_id, code, name) values
        ('${T_UNIT}', '${A[0]}', '${T.ativo}', 'P-101', 'Bomba 101'), ('${T_UNIT}', '${A[1]}', '${T.ativo}', 'P-102', 'Bomba 102')`)
      await tx.unsafe(`insert into ptw.person (unit_id, id, name, login) values ('${T_UNIT}', '${P.carla}', 'Carla Dias', 'carla'), ('${T_UNIT}', '${P.davi}', 'Davi Melo', 'davi')`)
      await tx.unsafe(`insert into ptw.person_role (unit_id, person_id, role_id, valid_until) values
        ('${T_UNIT}', '${T_ANA}', '${T.sol}', '2099-12-31'), ('${T_UNIT}', '${P.carla}', '${T.emi}', '2099-12-31'), ('${T_UNIT}', '${P.davi}', '${T.exe}', '2099-12-31')`)
      await tx.unsafe(`insert into ptw.template (unit_id, id, name) values ('${T_UNIT}', '${TPLX}', 'Manutenção elétrica')`)
      await tx.unsafe(`insert into ptw.template_version (unit_id, id, template_id, number, max_window, form) values
        ('${T_UNIT}', '${VERX}', '${TPLX}', 1, interval '12 hours', '{"sections": []}')`)
      await tx.unsafe(`insert into ptw.stage (unit_id, id, version_id, position, name, kind) values ${NAMES.map((n, i) =>
        `('${T_UNIT}', '${ST[i]}', '${VERX}', ${i}, '${n}', ${KINDS[i] ? `'${KINDS[i]}'` : "null"})`).join(", ")}`)
      await tx.unsafe(`insert into ptw.sign_slot (unit_id, id, version_id, stage_id, position, meaning, role_ids) values ${NAMES.map((n, i) =>
        `('${T_UNIT}', '${SL[i]}', '${VERX}', '${ST[i]}', 0, 'Assina ${n}', array['${ROLES[i]}'::uuid])`).join(", ")}`)
      await tx.unsafe(`select ptw.version_activate('${T_UNIT}', '${VERX}')`)
    })
    app = await buildApp({ config: testConfig({ unit: T_UNIT, db: db.config, checkResponses: true }), driver: postgresDriver(db.config), logger: false })
    await app.ready()
  })
  afterAll(async () => { await app?.close(); await db?.drop() })

  async function emitted(asset: string): Promise<Detail> {
    const r0 = await call("ana", "POST", "/permits", { templateId: TPLX, locationId: L1, windowStart: hours(-0.2), windowEnd: hours(8), scope: "Troca do disjuntor", assetIds: [asset] })
    expect(r0.status, r0.body).toBe(201)
    const d0 = r0.json()
    const r1 = await call("ana", "POST", `/permits/${d0.permit.id}/submit`, undefined, { "if-match": `"${d0.permit.rowVersion}"` })
    expect(r1.status, r1.body).toBe(200)
    const r2 = await sign("carla", r1.json(), 1)
    expect(r2.status, r2.body).toBe(200)
    return r2.json()
  }

  it("ciclo: Emitida na Preparação, Ativa na Execução e no Teste; o estado só muda nas obrigatórias", async () => {
    let d = await emitted(A[0])
    expect(d.permit.state).toBe("emitida")
    expect(d.currentStageId).toBe(ST[2])
    // Fora da vez: o Aceite no campo espera a Preparação (PTW20).
    const early = await sign("davi", d, 3)
    expect(early.status, early.body).toBe(422)
    expect(early.json().code).toBe("PTW20")

    const steps: [Who, number, string, string | null][] = [
      ["davi", 2, "emitida", ST[3]], ["davi", 3, "ativa", ST[4]], ["davi", 4, "ativa", ST[5]],
      ["carla", 5, "ativa", ST[6]], ["davi", 6, "entregue", ST[7]], ["carla", 7, "encerrada", null],
    ]
    for (const [who, i, state, next] of steps) {
      const r = await sign(who, d, i)
      expect(r.status, `${NAMES[i]}: ${r.body}`).toBe(200)
      d = r.json()
      expect(d.permit.state, NAMES[i]).toBe(state)
      expect(d.currentStageId ?? null, NAMES[i]).toBe(next)
    }
  })

  it("Parar sem retomada durante a Execução: a próxima é a Entrega, e Execução e Teste ficam para trás", async () => {
    let d = await emitted(A[1])
    for (const i of [2, 3]) { const r = await sign("davi", d, i); expect(r.status, r.body).toBe(200); d = r.json() }
    expect(d.permit.state).toBe("ativa")
    expect(d.currentStageId).toBe(ST[4])
    const stop = await call("davi", "POST", `/permits/${d.permit.id}/stop`, { reason: "Chuva forte" })
    expect(stop.status, stop.body).toBe(200)
    d = stop.json()
    expect(d.permit.state).toBe("suspensa")
    expect(d.currentStageId).toBe(ST[6])
    const r = await sign("davi", d, 6)
    expect(r.status, r.body).toBe(200)
    expect(r.json().permit.state).toBe("entregue")
  })

  it("ativação pela API: etapas livres antes da Entrega passam; depois da Entrega, PTW15", async () => {
    const role = await call("ana", "POST", "/types", { family: "cargo", label: "Responsável SPEC 030" })
    expect(role.status, role.body).toBe(201)
    const roleId = (role.json() as unknown as { id: string }).id
    const make = async (name: string, kinds: (string | null)[]) => {
      const res = await call("ana", "POST", "/templates", { name, version: {
        id: randomUUID(), separation: [], locationTypeIds: [], assetTypeIds: [], workTypeIds: [],
        stages: kinds.map((kind, i) => ({ id: randomUUID(), ...(kind ? { kind } : {}), name: kind ?? `Livre ${i}`,
          slots: [{ id: randomUUID(), kind: "cargo", roleIds: [roleId], personId: null, meaning: "Assina", min: 1, required: true }] })),
      } })
      expect(res.status, res.body).toBe(201)
      const t = res.json() as unknown as { id: string; versions: { id: string; revision: number }[] }
      return call("ana", "POST", `/templates/${t.id}/versions/${t.versions[0].id}/activate`, undefined, { "if-match": `"${t.versions[0].revision}"` })
    }
    const ok = await make("Fluxo da planta", ["solicitacao", "emissao", null, null, "aceite_campo", null, null, null, null, "entrega", "aceite_area"])
    expect(ok.status, ok.body).toBe(200)
    const bad = await make("Livre depois da Entrega", ["solicitacao", "emissao", "aceite_campo", "entrega", null, "aceite_area"])
    expect(bad.status, bad.body).toBe(422)
    expect(bad.json()).toMatchObject({ code: "PTW15" })
    expect(bad.body).toMatch(/depois da Entrega/)
  })
})

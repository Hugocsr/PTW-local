/** SPEC 038: a rubrica pela porta da API (envio do PNG, corpo do ato, minha assinatura). */
import { describe, expect, it } from "vitest"
import { boot, detailOf, err, permitIn, rowKey, slotOf } from "./testkit"

const png = () => new Blob([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3])], { type: "image/png" })

describe("api: rubrica (SPEC 038)", () => {
  it("rabiscar: envia o PNG (HEAD, PUT /blobs) e assina com tipo e SHA-256", async () => {
    const p = permitIn("em_analise")
    const { port, srv } = await boot("Marina Costa", [p], {
      "HEAD /blobs/:sha": () => ({ status: 404 }),
      "PUT /blobs/:sha": (c) => ({ status: 201, body: { sha256: c.path.split("/").pop(), size: 11, mime: "image/png", storedAt: "2026-12-04T10:00:00Z" } }),
      [`POST ${rowKey(p)}/signatures`]: () => ({ body: detailOf(p, { state: "emitida", rowVersion: p.rowVersion + 1 }) }),
    })
    const r = await port.permits.act({ kind: "sign", permitId: p.id, slotId: slotOf(p), personId: "", mark: { kind: "desenho" }, markPng: png() }).done
    expect(r).toBeNull()
    const put = srv.find("PUT", /^\/blobs\//)[0]!
    const sha = put.path.split("/").pop()!
    expect(sha).toMatch(/^[0-9a-f]{64}$/)
    expect(srv.find("POST", /signatures$/)[0]!.body).toMatchObject({ slotId: slotOf(p), mark: { kind: "desenho", sha256: sha } })
  })

  it("usar a cadastrada: não envia imagem; Enviar leva a rubrica no corpo", async () => {
    const p = permitIn("em_analise")
    const d = permitIn("rascunho")
    const { port, srv } = await boot("Marina Costa", [p, d], {
      [`POST ${rowKey(p)}/signatures`]: () => ({ body: detailOf(p, { state: "emitida", rowVersion: p.rowVersion + 1 }) }),
      [`POST ${rowKey(d)}/submit`]: () => err(422, "PTW38", "Falta a sua rubrica para assinar"),
    })
    expect(await port.permits.act({ kind: "sign", permitId: p.id, slotId: slotOf(p), personId: "", mark: { kind: "cadastrada" } }).done).toBeNull()
    expect(srv.find("PUT", /^\/blobs\//)).toHaveLength(0)
    expect(srv.find("POST", /signatures$/)[0]!.body).toMatchObject({ mark: { kind: "cadastrada" } })
    const refused = await port.permits.act({ kind: "sign", permitId: d.id, slotId: slotOf(d), personId: "", mark: { kind: "cadastrada" } }).done
    expect(refused?.code).toBe("PTW38")
    expect(srv.find("POST", /submit$/)[0]!.body).toEqual({ mark: { kind: "cadastrada" } })
  })

  it("minha assinatura: 404 = não tem; 200 traz a URL da imagem; guardar envia o PNG e PUT /me/signature", async () => {
    let has = false
    const { port, srv } = await boot("Marina Costa", [], {
      "GET /me/signature": () => (has ? { body: { sha256: "ab".repeat(32), createdAt: "2026-12-04T10:00:00Z" } } : err(404, "PTA04", "Não existe")),
      "HEAD /blobs/:sha": () => ({ status: 200 }),
      "PUT /me/signature": (c) => { has = true; return { body: { sha256: (c.body as { sha256: string }).sha256, createdAt: "2026-12-04T10:00:00Z" } } },
      "DELETE /me/signature": () => ({ status: 204 }),
      "POST /people/:id/signature/revoke": () => ({ body: { revoked: true } }),
    })
    expect(await port.session.mySignature()).toBeNull()
    expect(await port.session.saveMySignature(png())).toBeNull()
    expect(srv.find("PUT", /^\/blobs\//)).toHaveLength(0) // o servidor já tinha o arquivo
    expect(srv.find("PUT", /^\/me\/signature$/)[0]!.body).toMatchObject({ sha256: expect.stringMatching(/^[0-9a-f]{64}$/) })
    const mine = await port.session.mySignature()
    expect(mine && "url" in mine ? mine.url : "").toContain("/me/signature/image")
    expect(await port.session.removeMySignature()).toBeNull()
    expect(await port.session.revokeSignature("p1", "Pedido da pessoa")).toEqual({ revoked: true })
    expect(srv.find("POST", /signature\/revoke$/)[0]!.body).toEqual({ reason: "Pedido da pessoa" })
  })

  it("a imagem de uma assinatura vem de /signatures/{id}/mark; sem rubrica, nada", async () => {
    const { port } = await boot("Marina Costa", [])
    const base = { id: "s1", permitId: "p", rev: 1, slotId: "x", personId: "y", signedAt: "", voidedAt: null, voidedReason: null }
    expect(port.permits.markUrl({ ...base, mark: { kind: "desenho", sha256: "ab".repeat(32) } })).toContain("/signatures/s1/mark")
    expect(port.permits.markUrl(base)).toBeUndefined()
  })
})

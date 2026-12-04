/**
 * SPEC 038: a rubrica. A pessoa da sessão cadastra, troca ou remove a própria (`/me/signature`); quem cuida
 * do cadastro só desativa a de outra pessoa, com motivo. As imagens são blobs PNG, servidos daqui.
 */
import { Readable } from "node:stream"
import type { FastifyReply } from "fastify"
import { defineRoutes } from "../app.js"
import type { Schemas } from "../contract/types.js"
import { withCtx, type Tx } from "../db.js"
import { pta } from "../errors/apiError.js"
import { idempotent } from "../http/idempotency.js"
import { S3 } from "../storage/s3.js"

async function mine(tx: Tx): Promise<Schemas["MySignature"] | null> {
  const rows = await tx<{ sha256: string; created_at: Date }[]>`
    select encode(sha256, 'hex') as sha256, created_at from ptw.person_signature
     where unit_id = ptw.current_unit() and person_id = ptw.current_person() and revoked_at is null`
  const r = rows[0]
  return r ? { sha256: r.sha256, createdAt: r.created_at.toISOString() } : null
}

/** O objeto de um blob PNG da unidade, ou nulo. */
async function pngKey(tx: Tx, sha: string): Promise<string | null> {
  const rows = await tx<{ object_key: string }[]>`
    select object_key from ptw.blob where unit_id = ptw.current_unit() and sha256 = decode(${sha}, 'hex') and mime = 'image/png'`
  return rows[0]?.object_key ?? null
}

export default defineRoutes((api) => {
  let storage: S3 | undefined
  const s3 = () => storage ??= new S3(api.config.storageUrl)

  async function sendPng(reply: FastifyReply, key: string) {
    const response = await s3().request("GET", key)
    if (!response.ok || !response.body) { await response.body?.cancel(); throw pta.unavailable() }
    reply.code(200).type("image/png").header("content-security-policy", "sandbox; default-src 'none'")
      .header("x-content-type-options", "nosniff").header("cache-control", "private, max-age=86400, immutable")
    const len = response.headers.get("content-length")
    if (len) reply.header("content-length", len)
    return reply.send(Readable.fromWeb(response.body as never))
  }

  api.op("getMySignature", async (req) => {
    const r = await withCtx(req, mine)
    if (!r) throw pta.notFound()
    return r
  })

  api.op("putMySignature", (req, reply) => idempotent(req, reply, async (tx) => {
    await tx`select ptw.my_signature_set(decode(${req.body.sha256}, 'hex'))`
    return (await mine(tx))!
  }))

  api.op("deleteMySignature", async (req, reply) => {
    await withCtx(req, (tx) => tx`select ptw.person_signature_revoke(ptw.current_person(), 'Removida pela própria pessoa')`)
    return reply.code(204).send()
  })

  api.op("getMySignatureImage", async (req, reply) => {
    const key = await withCtx(req, async (tx) => { const r = await mine(tx); return r ? pngKey(tx, r.sha256) : null })
    if (!key) throw pta.notFound()
    return sendPng(reply, key)
  })

  api.op("revokePersonSignature", (req, reply) => idempotent(req, reply, async (tx) => {
    const rows = await tx<{ revoked: boolean }[]>`select ptw.person_signature_revoke(${req.params.id}::uuid, ${req.body.reason}) as revoked`
    return { revoked: rows[0]?.revoked === true }
  }))

  api.op("getSignatureMark", async (req, reply) => {
    const key = await withCtx(req, async (tx) => {
      // Quem vê a PT vê a rubrica (rascunho de outra pessoa não aparece, como no detalhe).
      const rows = await tx<{ object_key: string }[]>`
        select b.object_key from ptw.signature g
          join ptw.permit p on p.unit_id = g.unit_id and p.id = g.permit_id
          join ptw.blob b on b.unit_id = g.unit_id and b.sha256 = g.mark_sha256 and b.mime = 'image/png'
         where g.unit_id = ptw.current_unit() and g.id = ${req.params.id}::uuid
           and not (p.number is null and p.author_id is distinct from ptw.current_person())`
      return rows[0]?.object_key ?? null
    })
    if (!key) throw pta.notFound()
    return sendPng(reply, key)
  })
})

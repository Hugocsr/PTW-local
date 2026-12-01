import type { FastifyRequest } from "fastify"
import { pta } from "../errors/apiError.js"
import type { Grant } from "./ldap.js"

export function checkGrants(req: FastifyRequest): void {
  const op = req.ptw.op
  if (!op?.secured) return
  const needed: Grant[] = []
  if (op.tags.includes("governanca")) needed.push("cadastro")
  if (op.tags.includes("identidade")) needed.push("modelos")
  if (op.tags.includes("auditoria")) needed.push("auditoria")
  if (op.tags.includes("integracoes")) needed.push("cadastro")
  if (/[Ee]xport/.test(op.operationId)) needed.push("exportacao")
  if (!["GET","HEAD"].includes(op.method)) {
    // SPEC 025: quem edita modelos cria Status da PT no Fluxo (só essa família; renomear e desativar seguem com Cadastro).
    const statusFromModels = op.operationId === "createType" && (req.body as { family?: string } | undefined)?.family === "status" && !!req.ptw.session?.grants.includes("modelos")
    if (op.tags.includes("cadastro") && !statusFromModels) needed.push("cadastro")
    if (op.tags.includes("modelos")) needed.push("modelos")
  }
  if (needed.some((p) => !req.ptw.session?.grants.includes(p))) throw pta.forbidden()
}

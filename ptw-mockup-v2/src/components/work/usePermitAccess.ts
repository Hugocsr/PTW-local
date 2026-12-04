/**
 * Opening a PT and opening one of its files are reads the audit log keeps (AGENTS.md · Auditoria): one
 * `acesso.pt.aberta` per PT opened (tab or step changes are not new reads) and `acesso.anexo.visto|baixado`
 * per file. Shared by the PT page and the wizard so both record the same.
 */
import { useCallback, useEffect, useRef } from "react"
import { useAudit } from "@/audit/store"
import { accessEvent } from "@/core/audit"
import type { Permit } from "@/permit/types"
import { usePermits } from "@/permit/store"

export function usePermitAccess(id: string | undefined, permit: Permit | undefined) {
  const { record, ctx } = useAudit()
  const { attachments } = usePermits()
  const found = !!permit
  const permitRef = useRef(permit)
  const attachmentsRef = useRef(attachments)
  useEffect(() => { permitRef.current = permit; attachmentsRef.current = attachments })
  useEffect(() => {
    const p = permitRef.current
    if (p) record([accessEvent("acesso.pt.aberta", { permit: { id: p.id, revision: p.revision } }, ctx())])
  }, [id, found, record, ctx])
  /** For AttachmentOpenContext: the file opened or downloaded. */
  return useCallback((attachmentId: string, how: "visto" | "baixado") => {
    const p = permitRef.current
    const a = attachmentsRef.current.find((x) => x.id === attachmentId)
    if (p && a) record([accessEvent(`acesso.anexo.${how}`, { permit: { id: p.id, revision: p.revision }, attachment: { id: a.id, permitId: a.permitId, fileName: a.fileName, kind: a.kind, sha256: a.sha256 } }, ctx())])
  }, [record, ctx])
}

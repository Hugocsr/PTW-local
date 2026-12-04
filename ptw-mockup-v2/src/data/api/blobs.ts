import type { RuleError } from "@/core/ptwErrors"
import type { createHttp } from "./http"

type Http = ReturnType<typeof createHttp>

/** SHA-256 (hexa) dos bytes. */
export async function sha256Of(bytes: ArrayBuffer): Promise<string> {
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes)
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("")
}

/** Envia um arquivo (`PUT /blobs/{sha256}`, se o servidor ainda não tem) e devolve o SHA-256. */
export async function uploadBlob(http: Http, blob: Blob): Promise<string | RuleError> {
  const bytes = await blob.arrayBuffer()
  const sha256 = await sha256Of(bytes)
  const has = await http.request<void>({ method: "HEAD", path: `/blobs/${sha256}` })
  if (has.ok) return sha256
  const up = await http.request<{ sha256: string }>({ method: "PUT", path: `/blobs/${sha256}`, file: new Blob([bytes], { type: blob.type || "application/octet-stream" }) })
  return up.ok ? sha256 : up.error
}

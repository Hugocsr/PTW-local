/**
 * Cópia para análise: JPEG com o lado maior limitado, gerada no aparelho. O original continua
 * intacto como evidência; só a cópia vai ao serviço (cabe nos limites e é leve em rede de planta).
 */
import { fitSize } from "./rules"

export async function sha256Of(blob: Blob): Promise<string> {
  const digest = await globalThis.crypto.subtle.digest("SHA-256", await blob.arrayBuffer())
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("")
}

/** Reduz a foto; nulo se o navegador não consegue decodificá-la (o servidor usa o original se couber). */
export async function analysisCopy(file: Blob, maxSide: number, quality: number): Promise<{ blob: Blob; sha256: string } | null> {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" })
    const { width, height } = fitSize(bmp.width, bmp.height, maxSide)
    const canvas = document.createElement("canvas")
    canvas.width = width; canvas.height = height
    const ctx = canvas.getContext("2d")
    if (!ctx) { bmp.close(); return null }
    ctx.drawImage(bmp, 0, 0, width, height)
    bmp.close()
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/jpeg", quality))
    return blob ? { blob, sha256: await sha256Of(blob) } : null
  } catch { return null }
}

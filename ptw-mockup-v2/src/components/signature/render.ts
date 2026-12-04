/**
 * SPEC 038: desenha a rubrica num canvas e gera o PNG gravado (fundo transparente, tinta escura, recortado
 * ao desenho e encaixado em até 600 × 200). "Escrever meu nome" usa a fonte manuscrita embutida.
 */
import "@fontsource/dancing-script/400.css"
import { fitMark, inkWidth, markBounds, MARK_MAX, MARK_PAD, type MarkStroke } from "@/core/signatureMark"

/** A tinta da imagem gravada: escura, legível sobre papel e sobre o cartão claro do tema escuro. */
export const MARK_INK = "#111827"
export const NAME_FONT = "Dancing Script"

/** Um traço suavizado (curvas pelos pontos médios), com espessura pela pressão. */
export function drawStrokes(ctx: CanvasRenderingContext2D, strokes: readonly MarkStroke[], ink: string, scale = 1) {
  ctx.strokeStyle = ink
  ctx.fillStyle = ink
  ctx.lineCap = "round"
  ctx.lineJoin = "round"
  for (const s of strokes) {
    if (s.length === 1) {
      ctx.beginPath(); ctx.arc(s[0].x, s[0].y, (inkWidth(s[0].p) * scale) / 2, 0, Math.PI * 2); ctx.fill(); continue
    }
    for (let i = 1; i < s.length; i++) {
      const a = s[i - 1], b = s[i]
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2
      const prev = i > 1 ? { x: (s[i - 2].x + a.x) / 2, y: (s[i - 2].y + a.y) / 2 } : a
      ctx.beginPath()
      ctx.lineWidth = inkWidth((a.p + b.p) / 2) * scale
      ctx.moveTo(prev.x, prev.y)
      ctx.quadraticCurveTo(a.x, a.y, mx, my)
      ctx.stroke()
    }
    const last = s[s.length - 1], before = s[s.length - 2]
    ctx.beginPath(); ctx.lineWidth = inkWidth(last.p) * scale
    ctx.moveTo((before.x + last.x) / 2, (before.y + last.y) / 2); ctx.lineTo(last.x, last.y); ctx.stroke()
  }
}

function toPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Não foi possível gerar a imagem da rubrica"))), "image/png"))
}

/** O PNG da rubrica desenhada, recortado e encaixado. */
export async function strokesToPng(strokes: readonly MarkStroke[]): Promise<Blob> {
  const box = markBounds(strokes)
  if (!box) throw new Error("Rubrica vazia")
  const pad = MARK_PAD + 4 // a espessura do traço passa da caixa dos pontos
  const fit = fitMark({ x0: box.x0 - 4, y0: box.y0 - 4, x1: box.x1 + 4, y1: box.y1 + 4 }, MARK_MAX, pad - 4)
  const c = document.createElement("canvas")
  c.width = fit.w; c.height = fit.h
  const ctx = c.getContext("2d")!
  ctx.translate(fit.dx, fit.dy)
  ctx.scale(fit.scale, fit.scale)
  drawStrokes(ctx, strokes, MARK_INK, 1)
  return toPng(c)
}

/** O nome da pessoa escrito com a fonte manuscrita, como PNG (a alternativa acessível ao desenho). */
export async function nameToPng(name: string): Promise<Blob> {
  const text = name.trim() || "Assinatura"
  const size = 64
  const font = `400 ${size}px "${NAME_FONT}", cursive`
  try { await document.fonts.load(font, text) } catch { /* sem a fonte, o navegador usa uma cursiva do sistema */ }
  const probe = document.createElement("canvas").getContext("2d")!
  probe.font = font
  const m = probe.measureText(text)
  const w = Math.ceil(m.width) + 2 * MARK_PAD + 8
  const h = Math.ceil(size * 1.45) + 2 * MARK_PAD
  const scale = Math.min(1, MARK_MAX.w / w, MARK_MAX.h / h)
  const c = document.createElement("canvas")
  c.width = Math.max(1, Math.round(w * scale)); c.height = Math.max(1, Math.round(h * scale))
  const ctx = c.getContext("2d")!
  ctx.scale(scale, scale)
  ctx.font = font
  ctx.fillStyle = MARK_INK
  ctx.textBaseline = "middle"
  ctx.fillText(text, MARK_PAD + 4, h / 2)
  return toPng(c)
}

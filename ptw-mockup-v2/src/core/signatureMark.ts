/**
 * SPEC 038: a rubrica desenhada. Puro (sem canvas): a geometria dos traços, quando um desenho vale como
 * rubrica, e o encaixe da imagem final (PNG transparente, até MARK_MAX, com margem). A tela desenha; o
 * banco confere a imagem (PNG até 200 KB); a validade da assinatura vem da sessão e da trilha.
 */

/** Um ponto do traço, em pixels CSS do quadro; `p` = pressão (0..1; mouse = 0.5). */
export interface MarkPoint { x: number; y: number; p: number }
export type MarkStroke = MarkPoint[]

export type MarkKind = "cadastrada" | "desenho" | "nome"

/** O tamanho máximo da imagem gravada (px) e a margem em volta do desenho. */
export const MARK_MAX = { w: 600, h: 200 } as const
export const MARK_PAD = 8
/** Limite do banco (ptw.mark_check). */
export const MARK_MAX_BYTES = 204_800
/** Um desenho só vale com tinta suficiente e alguma largura e altura (ponto solto e risco curto não valem). */
export const MARK_MIN = { ink: 120, w: 40, h: 15 } as const

export interface MarkBox { x0: number; y0: number; x1: number; y1: number }

export function strokeLength(s: MarkStroke): number {
  let n = 0
  for (let i = 1; i < s.length; i++) n += Math.hypot(s[i].x - s[i - 1].x, s[i].y - s[i - 1].y)
  return n
}

/** A caixa que contém todos os pontos (nula sem pontos). */
export function markBounds(strokes: readonly MarkStroke[]): MarkBox | null {
  let b: MarkBox | null = null
  for (const s of strokes) for (const pt of s) {
    if (!b) b = { x0: pt.x, y0: pt.y, x1: pt.x, y1: pt.y }
    else { b.x0 = Math.min(b.x0, pt.x); b.y0 = Math.min(b.y0, pt.y); b.x1 = Math.max(b.x1, pt.x); b.y1 = Math.max(b.y1, pt.y) }
  }
  return b
}

export type MarkProblem = "vazio" | "curto"

/** Por que o desenho ainda não vale como rubrica (nulo = vale). */
export function markProblem(strokes: readonly MarkStroke[]): MarkProblem | null {
  const ink = strokes.reduce((n, s) => n + strokeLength(s), 0)
  const b = markBounds(strokes)
  if (!b || ink === 0) return "vazio"
  if (ink < MARK_MIN.ink || b.x1 - b.x0 < MARK_MIN.w || b.y1 - b.y0 < MARK_MIN.h) return "curto"
  return null
}

export const MARK_PROBLEM_TEXT: Record<MarkProblem, string> = {
  vazio: "Desenhe sua rubrica no quadro.",
  curto: "Rubrica muito curta: desenhe sua assinatura como faria no papel.",
}

/**
 * Como a caixa do desenho cabe na imagem final: escala (nunca amplia), tamanho da imagem e deslocamento,
 * com `pad` de margem. A imagem tem pelo menos 1×1.
 */
export function fitMark(box: MarkBox, max: { w: number; h: number } = MARK_MAX, pad = MARK_PAD): { scale: number; w: number; h: number; dx: number; dy: number } {
  const bw = Math.max(1, box.x1 - box.x0), bh = Math.max(1, box.y1 - box.y0)
  const scale = Math.min(1, (max.w - 2 * pad) / bw, (max.h - 2 * pad) / bh)
  const w = Math.max(1, Math.ceil(bw * scale + 2 * pad)), h = Math.max(1, Math.ceil(bh * scale + 2 * pad))
  return { scale, w, h, dx: pad - box.x0 * scale, dy: pad - box.y0 * scale }
}

/** Espessura do traço num ponto: mais fina no mouse, varia com a pressão da caneta. */
export const inkWidth = (p: number, base = 2.4) => base * (0.55 + Math.min(1, Math.max(0, p)) * 0.9)

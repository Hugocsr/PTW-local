import { useEffect, useLayoutEffect, useRef, type PointerEvent as ReactPointerEvent } from "react"
import { EraserIcon, Undo2Icon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { MarkPoint, MarkStroke } from "@/core/signatureMark"
import { drawStrokes } from "./render"

/**
 * Quadro de rubrica (SPEC 038, design system): mouse, dedo ou caneta (Pointer Events), traço suavizado e
 * mais grosso com a pressão da caneta. A página não rola enquanto se desenha (`touch-action: none`).
 * Controlado: os traços vêm e voltam por `strokes`/`onChange`. Limpar e Desfazer ficam abaixo.
 */
export function SignaturePad({ strokes, onChange, label, describedBy, disabled = false, className }: {
  strokes: readonly MarkStroke[]
  onChange: (strokes: MarkStroke[]) => void
  /** O nome acessível do quadro (ex.: "Quadro para desenhar sua rubrica"). */
  label: string
  describedBy?: string
  disabled?: boolean
  className?: string
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const live = useRef<MarkStroke | null>(null)
  const latest = useRef(strokes)
  useLayoutEffect(() => { latest.current = strokes })

  // Redesenha com a resolução da tela e a cor do tema (o quadro segue claro/escuro; a imagem gravada não).
  const paint = () => {
    const c = canvas.current
    if (!c) return
    const r = c.getBoundingClientRect()
    const dpr = window.devicePixelRatio || 1
    if (c.width !== Math.round(r.width * dpr) || c.height !== Math.round(r.height * dpr)) { c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr) }
    const ctx = c.getContext("2d")
    if (!ctx) return
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, r.width, r.height)
    const ink = getComputedStyle(c).color || "#111827"
    drawStrokes(ctx, live.current ? [...latest.current, live.current] : latest.current, ink)
  }
  useEffect(paint)
  useEffect(() => {
    const c = canvas.current
    if (!c || typeof ResizeObserver === "undefined") return
    const ro = new ResizeObserver(() => paint())
    ro.observe(c)
    return () => ro.disconnect()
  }, [])

  const pointOf = (e: PointerEvent | ReactPointerEvent<HTMLCanvasElement>): MarkPoint => {
    const r = canvas.current!.getBoundingClientRect()
    const p = e.pointerType === "pen" && e.pressure > 0 ? e.pressure : 0.5
    return { x: e.clientX - r.left, y: e.clientY - r.top, p }
  }
  const down = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (disabled || (e.pointerType === "mouse" && e.button !== 0)) return
    e.preventDefault()
    canvas.current?.setPointerCapture(e.pointerId)
    live.current = [pointOf(e)]
    paint()
  }
  const move = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!live.current) return
    const events = typeof e.nativeEvent.getCoalescedEvents === "function" ? e.nativeEvent.getCoalescedEvents() : []
    for (const ev of events.length ? events : [e.nativeEvent]) live.current.push(pointOf(ev))
    paint()
  }
  const up = () => {
    if (!live.current) return
    const s = live.current
    live.current = null
    onChange([...latest.current, s])
  }

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      {/* A folha clara com a linha de base: o mesmo papel em tema claro ou escuro. */}
      <div className={cn("relative overflow-hidden rounded-md border bg-white", disabled && "opacity-60")}>
        <canvas ref={canvas} role="img" aria-label={label} aria-describedby={describedBy}
          className="block h-36 w-full cursor-crosshair touch-none text-gray-900 select-none sm:h-40"
          onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up} />
        <div aria-hidden className="pointer-events-none absolute inset-x-6 bottom-7 border-b border-dashed border-gray-300" />
        {strokes.length === 0 && <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-2 text-center text-xs text-gray-500">Assine aqui</span>}
      </div>
      <div className="flex gap-2">
        <Button type="button" variant="outline" size="sm" className="min-h-11 md:min-h-8" disabled={disabled || strokes.length === 0} onClick={() => onChange(strokes.slice(0, -1))}>
          <Undo2Icon aria-hidden />Desfazer
        </Button>
        <Button type="button" variant="outline" size="sm" className="min-h-11 md:min-h-8" disabled={disabled || strokes.length === 0} onClick={() => onChange([])}>
          <EraserIcon aria-hidden />Limpar
        </Button>
      </div>
    </div>
  )
}

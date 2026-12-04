import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react"
import { CheckIcon, ChevronLeftIcon, ChevronRightIcon, CircleSlashIcon, LockIcon, Undo2Icon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { TONE_SOLID, TONE_TEXT } from "@/components/shell/Status"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useT } from "@/components/shell/i18n"
import { cn } from "@/lib/utils"

/*
 * Pieces of the model's stage rail (aba Etapas): one chip per stage, the same for the fixed
 * "Escopo" and for every stored stage, so the rail reads as one sequence.
 */

/** Where a permit's stage stands (the template editor gives none); `devolvida`: where the PT was returned to its requester. */
export type StageChipStatus = "feita" | "atual" | "futura" | "pulada" | "devolvida"

/**
 * One stage on the rail: "ETAPA N", the name and a short meta line. Fixed width; the rail scrolls sideways.
 * `on` is the stage open below. `status` (a permit's rail) marks it: done = soft green card with a white check
 * in a green disc and its meta in green (told apart from a future stage at a glance); not done = slash; not
 * reached = muted. Never colour alone: the check and the meta line say it in words. `disabled`: it cannot open yet.
 */
export function StageChip({ n, name, meta, on, onClick, corner, status, disabled, fill }: { n: number; name: string; meta: string; on: boolean; onClick: () => void; corner?: ReactNode; status?: StageChipStatus; disabled?: boolean; /** Grow to share the rail's width when every stage fits (never below its own width; past that the rail scrolls). */ fill?: boolean }) {
  const { t } = useT()
  // When the ellipsis cuts the name or the meta line, a tooltip shows both in full (checked when it would open, so
  // a chip that fits gets none), after 1 s still: a passing mouse gets none.
  const nameRef = useRef<HTMLSpanElement>(null)
  const metaRef = useRef<HTMLSpanElement>(null)
  const [tip, setTip] = useState(false)
  const cut = (el: HTMLElement | null) => !!el && el.scrollWidth > el.clientWidth
  const openTip = (open: boolean) => setTip(open && (cut(nameRef.current) || cut(metaRef.current)))
  const button = (
      <button type="button" aria-current={on ? "step" : undefined} onClick={onClick} disabled={disabled}
        className={cn("flex min-h-14 shrink-0 flex-col items-start gap-1 rounded-lg border pt-3 pb-2 pl-3 text-left transition-[color,background-color,border-color,box-shadow] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed",
          // The lock corner (template editor) needs its own room; the PT rail has none and gives the name the space.
          corner ? "w-36 pr-9" : fill ? "w-full min-w-40 pr-3" : "w-40 pr-3",
          on ? "border-primary text-foreground shadow-elev-2"
            : disabled ? "border-dashed border-border-strong bg-background text-muted-foreground"
            // Done: the state's solid green border (3.3:1 on the page; WCAG 1.4.11), no fill; the check and the green meta say "concluída".
            : status === "feita" ? "border-st-ok-solid hover:border-primary"
            : status === "devolvida" ? "border-st-attention-border bg-st-attention-surface hover:border-primary"
            : "border-border-strong bg-background hover:border-primary hover:bg-surface-well")}>
        {/* The color marks the selection. */}
        <span className={cn("flex items-center gap-1 type-eyebrow", on ? "text-primary" : "text-muted-foreground")}>
          {status === "feita" && <span className={cn("grid size-4 shrink-0 place-items-center rounded-full text-white", TONE_SOLID.ok)} aria-hidden><CheckIcon className="size-3" strokeWidth={3.5} /></span>}
          {status === "pulada" && <CircleSlashIcon className="size-3.5 shrink-0" aria-hidden />}
          {status === "devolvida" && <Undo2Icon className={cn("size-3.5 shrink-0", TONE_TEXT.attention)} aria-hidden />}
          {t("fe.stage", { n })}
        </span>
        <span ref={nameRef} className={cn("type-section max-w-full truncate whitespace-nowrap", status === "futura" && !on && "text-muted-foreground")}>{name}</span>
        <span ref={metaRef} className={cn("type-data max-w-full truncate whitespace-nowrap", status === "feita" ? cn("font-semibold", TONE_TEXT.ok) : status === "devolvida" ? cn("font-semibold", TONE_TEXT.attention) : on ? "font-semibold text-foreground/80" : "text-muted-foreground")}>{meta}</span>
      </button>
  )
  return (
    <li className={cn("group/chip relative snap-start", fill ? "min-w-40 flex-1" : "shrink-0")}>
      {/* The open chip's top line (a tab marker): drawn over the border, so it never changes the chip's height. */}
      {on && <span aria-hidden className="pointer-events-none absolute inset-x-px top-px z-10 h-1 rounded-t-[7px] bg-primary" />}
      {/* Same width for every stage; name and meta truncate, so renaming never reflows the rail. */}
      <Tooltip open={tip} onOpenChange={openTip} delayDuration={1000}>
        <TooltipTrigger asChild>{button}</TooltipTrigger>
        <TooltipContent className="max-w-xs">
          <span className="flex flex-col gap-0.5"><span className="font-semibold">{name}</span><span>{meta}</span></span>
        </TooltipContent>
      </Tooltip>
      {corner}
    </li>
  )
}

/** Corner of a stage that cannot be removed: a lock revealed on hover/focus, with the reason (SPEC 030). */
export function StageLockCorner() {
  const { t } = useT()
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span role="img" tabIndex={0} aria-label={t("fe.stageFixed")}
          className="pointer-events-none absolute top-1.5 right-1.5 flex size-7 items-center justify-center text-muted-foreground opacity-0 transition-opacity group-hover/chip:pointer-events-auto group-hover/chip:opacity-100 group-focus-within/chip:pointer-events-auto group-focus-within/chip:opacity-100 [&_svg]:size-3.5">
          <LockIcon aria-hidden />
        </span>
      </TooltipTrigger>
      <TooltipContent>{t("fe.stageFixed")}</TooltipContent>
    </Tooltip>
  )
}

/** The link between two chips where no stage can be inserted; `done` (both sides done) draws the path already walked in green. */
export function RailLine({ done = false }: { done?: boolean }) {
  return <li aria-hidden className="flex items-center px-1"><span className={cn("w-6", done ? cn("h-0.5", TONE_SOLID.ok) : "h-px bg-border-strong")} /></li>
}

/** The stage number in a filled circle, left of the stage name. */
export function StageNumber({ n, className }: { n: number; className?: string }) {
  return <span className={cn("grid size-8 shrink-0 place-items-center rounded-full bg-primary text-[0.9375rem] font-semibold text-primary-foreground tabular-nums", className)} aria-hidden>{n}</span>
}

/**
 * Where the PT is on its rail, in words above it: "Etapa 4 de 7 · Aceite no campo · 3 concluídas" (no
 * percentage: stages do not weigh the same, and a PT's progress on paper is not progress in the field).
 */
export function RailProgress({ n, total, done, current, className }: { n: number; total: number; done: number; current?: string; className?: string }) {
  const all = done === total
  return (
    <p className={cn("flex flex-wrap items-center gap-x-2 gap-y-0.5 type-meta tabular-nums", className)}>
      {all
        ? <span className={cn("flex items-center gap-1.5 font-medium", TONE_TEXT.ok)}><CheckIcon className="size-3.5" strokeWidth={3} aria-hidden />{total} de {total} concluídas</span>
        : <><span className="font-medium text-foreground">Etapa {n} de {total}{current ? ` · ${current}` : ""}</span>{done > 0 && <span>· {done} {done === 1 ? "concluída" : "concluídas"}</span>}</>}
    </p>
  )
}

/**
 * A rail that scrolls sideways (more stages than fit): `edges` says whether there is more to the left or right
 * (to light the arrows and the fades), `scroll` moves about one stage. The mouse wheel scrolls it sideways
 * (a native non-passive listener: React's onWheel cannot preventDefault). `dep` re-measures when stages change.
 */
export function useRailScroll(ref: RefObject<HTMLElement | null>, dep: unknown) {
  const [edges, setEdges] = useState({ left: false, right: false })
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      if (!e.deltaY || el.scrollWidth <= el.clientWidth) return
      e.preventDefault()
      el.scrollLeft += e.deltaY
    }
    const update = () => setEdges({ left: el.scrollLeft > 4, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 })
    update()
    el.addEventListener("wheel", onWheel, { passive: false })
    el.addEventListener("scroll", update, { passive: true })
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => { el.removeEventListener("wheel", onWheel); el.removeEventListener("scroll", update); ro.disconnect() }
  }, [ref, dep])
  const scroll = (dir: 1 | -1) => ref.current?.scrollBy({ left: dir * 200, behavior: "smooth" })
  return { edges, scroll }
}

/** The rail's arrows, grouped beside its label (never over the cards); from md (a narrow desktop window too), only when it overflows; a phone drags. */
export function RailArrows({ edges, scroll }: ReturnType<typeof useRailScroll>) {
  const { t } = useT()
  if (!edges.left && !edges.right) return null
  return (
    <div className="hidden shrink-0 items-center gap-1 md:flex">
      <Button variant="outline" size="icon" aria-label={t("fe.scrollPrev")} disabled={!edges.left} onClick={() => scroll(-1)} className="size-8 rounded-full [&_svg]:size-4"><ChevronLeftIcon /></Button>
      <Button variant="outline" size="icon" aria-label={t("fe.scrollNext")} disabled={!edges.right} onClick={() => scroll(1)} className="size-8 rounded-full [&_svg]:size-4"><ChevronRightIcon /></Button>
    </div>
  )
}

/** Fades at the cut edges: there are more stages past them. `from` is the surface the rail sits on. */
export function RailFades({ edges, from = "from-card" }: { edges: { left: boolean; right: boolean }; from?: string }) {
  return <>
    {edges.left && <div aria-hidden className={cn("pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r to-transparent", from)} />}
    {edges.right && <div aria-hidden className={cn("pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l to-transparent", from)} />}
  </>
}

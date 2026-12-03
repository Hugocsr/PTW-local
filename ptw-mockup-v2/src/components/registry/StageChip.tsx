import { useRef, useState, type ReactNode } from "react"
import { LockIcon } from "lucide-react"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useT } from "@/components/shell/i18n"
import { cn } from "@/lib/utils"

/*
 * Pieces of the model's stage rail (aba Etapas): one chip per stage, the same for the fixed
 * "Escopo" and for every stored stage, so the rail reads as one sequence.
 */

/** One stage on the rail: "ETAPA N", the name and a short meta line. Fixed width; the rail scrolls sideways. */
export function StageChip({ n, name, meta, on, onClick, corner }: { n: number; name: string; meta: string; on: boolean; onClick: () => void; corner?: ReactNode }) {
  const { t } = useT()
  // When the ellipsis cuts the name or the meta line, a tooltip shows both in full (checked when it would open, so
  // a chip that fits gets none), after 1 s still: a passing mouse gets none.
  const nameRef = useRef<HTMLSpanElement>(null)
  const metaRef = useRef<HTMLSpanElement>(null)
  const [tip, setTip] = useState(false)
  const cut = (el: HTMLElement | null) => !!el && el.scrollWidth > el.clientWidth
  const openTip = (open: boolean) => setTip(open && (cut(nameRef.current) || cut(metaRef.current)))
  const button = (
      <button type="button" aria-current={on ? "step" : undefined} onClick={onClick}
        className={cn("flex min-h-14 w-36 shrink-0 flex-col items-start gap-1 rounded-lg border py-2 pr-9 pl-3 text-left transition-[color,background-color,border-color,box-shadow] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          on ? "border-primary bg-primary/10 text-foreground shadow-elev-2" : "border-border-strong bg-background hover:border-primary hover:bg-surface-well")}>
        {/* type-label geometry; the color marks the selection. */}
        <span className={cn("text-[0.6875rem] leading-4 font-semibold tracking-[0.07em] uppercase tabular-nums", on ? "text-primary" : "text-muted-foreground")}>{t("fe.stage", { n })}</span>
        <span ref={nameRef} className="type-section max-w-full truncate whitespace-nowrap">{name}</span>
        <span ref={metaRef} className="type-data max-w-full truncate whitespace-nowrap text-muted-foreground">{meta}</span>
      </button>
  )
  return (
    <li className="group/chip relative shrink-0">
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

/** Plain line between two chips where no stage can be inserted. */
export function RailLine() {
  return <li aria-hidden className="flex items-center px-1"><span className="h-px w-6 bg-border-strong" /></li>
}

/** The stage number in a filled circle, left of the stage name. */
export function StageNumber({ n, className }: { n: number; className?: string }) {
  return <span className={cn("grid size-8 shrink-0 place-items-center rounded-full bg-primary text-[0.9375rem] font-semibold text-primary-foreground tabular-nums", className)} aria-hidden>{n}</span>
}

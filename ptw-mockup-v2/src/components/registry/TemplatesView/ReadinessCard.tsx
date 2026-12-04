/** "Para ativar, falta": what blocks activating a draft version, grouped by stage; collapsible. */
import { useState } from "react"
import { CircleAlertIcon, ListChecksIcon } from "lucide-react"
import { Collapsible, CollapsibleTrigger } from "@/components/ui/collapsible"
import { DisclosureButton, DisclosureContent } from "@/components/shell/DisclosureButton"
import { PanelCard } from "@/components/shell/Page"
import { useT } from "@/components/shell/i18n"
import { cn } from "@/lib/utils"
import type { StageIssues } from "./shared"

/**
 * Open by default; a click on the heading (or anywhere on the card when closed) folds and unfolds it. Trying to activate (`alarm`) turns the alerts red and
 * opens it again. From xl it fills the side column down to the end of the stages card and scrolls inside; stacked
 * (below xl) the list stops at 16rem and scrolls.
 */
/** `title`: the heading of the card ("Para ativar, falta:" by default; the permit says "Para enviar, falta:"). */
export function ReadinessCard({ groups, alarm, title }: { groups: StageIssues[]; alarm: boolean; title?: string }) {
  const { t } = useT()
  const [open, setOpen] = useState(true)
  // A new activation attempt reopens a folded card (adjusted while rendering, not in an effect).
  const [seenAlarm, setSeenAlarm] = useState(alarm)
  if (alarm !== seenAlarm) {
    setSeenAlarm(alarm)
    if (alarm) setOpen(true)
  }
  const total = groups.reduce((n, g) => n + g.items.length, 0)
  return (
    <PanelCard role={alarm ? "alert" : "status"} className={cn("gap-0 overflow-hidden", open && "xl:min-h-0 xl:flex-1")}>
      <Collapsible open={open} onOpenChange={setOpen} className="flex min-h-0 flex-1 flex-col">
        {/* The whole heading is the toggle; with -m-6/p-6 the card's padding is clickable too (all of the card when closed).
            Open: p-6/-mb-6 centers the title in the hover fill (24 px above and below) without moving the list. */}
        <CollapsibleTrigger asChild>
          <DisclosureButton open={open} className={cn("shrink-0", open ? "-mx-6 -mt-6 -mb-6 rounded-b-none p-6" : "-m-6 p-6")}>
            <ListChecksIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            <span className="min-w-0 flex-1 type-section">{title ?? t("md.readinessTitle")}</span>
            <span className="min-w-6 rounded-full bg-secondary px-2 py-0.5 text-center type-meta font-semibold tabular-nums text-secondary-foreground">{total}</span>
          </DisclosureButton>
        </CollapsibleTrigger>
        {/* Stacked: no flex-1, since a flex-grown item ignores the animated height (it would open and shut at once).
            From xl it fills the card (flex-1) so the list below scrolls inside; there the card's own height jumps.
            -mx-6/-mb-6: the scroll area reaches the card's edges, like the stages card (bar at the right edge, the list
            scrolls under the bottom padding). */}
        <DisclosureContent className="-mx-6 -mb-6 flex min-h-0 flex-col xl:flex-1">
          {/* Grouped by the stage where each problem is fixed ("Etapa 3 · Planejamento"), only stages with problems. */}
          <div className="scroll-auto-hide mt-6 flex max-h-64 min-h-0 flex-col gap-6 overflow-y-auto px-6 pb-6 xl:max-h-none">
            {groups.map((g) => (
              <div key={g.key} className="flex flex-col gap-2">
                <p className="type-meta font-semibold text-muted-foreground">{t("fe.stage", { n: g.n })} · {g.key === "dados" ? t("fe.requestData") : g.name}</p>
                <ul className="flex flex-col gap-2">
                  {g.items.map((text) => (
                    <li key={text} className="flex items-start gap-2 type-meta">
                      {/* h-4 = one type-meta line: the icon sits centered on the first line, also when the text wraps. */}
                      <span className="flex h-4 shrink-0 items-center"><CircleAlertIcon className={cn("size-3.5", alarm ? "text-st-stop-fg" : "text-st-attention-fg")} aria-hidden /></span>
                      {/* The problem reads in ink; only the stage heading above stays light. */}
                      <span className="min-w-0 text-foreground">{text}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </DisclosureContent>
      </Collapsible>
    </PanelCard>
  )
}

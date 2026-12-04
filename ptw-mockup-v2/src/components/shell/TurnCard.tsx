import { useState } from "react"
import { CircleAlertIcon, CloudOffIcon, HourglassIcon, PenLineIcon } from "lucide-react"
import { TONE_SOLID, TONE_TEXT, type StatusTone } from "@/components/shell/Status"
import { Button } from "@/components/ui/button"
import { InfoTip } from "@/components/shell/InfoTip"
import { cn } from "@/lib/utils"

export interface TurnCardNow { stage: string; action: string; who: { id: string; name: string }[]; role: string; nobody: string | null }
export interface TurnCardThen { stage: string; role: string }

const MAX_NAMES = 3

/**
 * "Agora / Depois" (side panel, under the state): who acts on the PT now and on which stage, and the stage
 * after it. Names only for now (any of them may sign; up to three, then "e mais N"); later stages say only
 * the cargo, since eligibility can still change. Blue when it is the session's person, red when nobody can,
 * grey otherwise; never colour alone (icon + words). Without the server it is grey and says so (never the
 * last colour it had).
 */
const MAX_ROLES = 2
/** "Emitente ou Supervisor e mais 5 cargos": a long list of cargos stays one line; the whole list in the ⓘ. */
function Roles({ text }: { text: string }) {
  const list = text.split(" ou ")
  if (list.length <= MAX_ROLES + 1) return <>{text}</>
  // "e mais N cargos ⓘ" never breaks apart: the ⓘ alone on a line reads as a stray icon.
  return <span>{list.slice(0, MAX_ROLES).join(" ou ")} <span className="inline-flex items-center gap-1 whitespace-nowrap">e mais {list.length - MAX_ROLES} cargos
    <InfoTip label="Todos os cargos que podem assinar">{list.join(", ")}</InfoTip></span></span>
}

export function TurnCard({ now, then, meId, serverDown = false }: { now: TurnCardNow | null; then: TurnCardThen | null; meId: string; serverDown?: boolean }) {
  const [all, setAll] = useState(false)
  if (!now && !then) return null
  const mine = !!now?.who.some((w) => w.id === meId)
  const tone: StatusTone = serverDown ? "neutral" : now?.nobody ? "stop" : mine ? "pending" : "neutral"
  const Icon = serverDown ? CloudOffIcon : now?.nobody ? CircleAlertIcon : mine ? PenLineIcon : HourglassIcon
  const names = now?.who.map((w) => (w.id === meId ? `${w.name} (você)` : w.name)) ?? []
  const shown = all ? names : names.slice(0, MAX_NAMES)
  const rest = names.length - shown.length
  return (
    <section aria-label="Quem age na PT" className="flex flex-col gap-3">
      {now && (
        <div className="flex gap-3">
          <span className={cn("w-1 shrink-0 rounded-full", TONE_SOLID[tone])} aria-hidden />
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className={cn("flex items-center gap-1.5 type-label", TONE_TEXT[tone])}><Icon className="size-3.5 shrink-0" aria-hidden />Agora · {now.stage}</span>
            {now.nobody
              ? <span className={cn("type-body font-medium", !serverDown && TONE_TEXT.stop)}>{now.nobody}</span>
              : <span className="type-body font-medium">{shown.join(", ")}{rest > 0 && <> <Button variant="link" className="h-auto min-h-11 p-0 font-normal text-muted-foreground md:min-h-0" onClick={() => setAll(true)}>e mais {rest}</Button></>}</span>}
            <span className="type-meta">{now.action}: <Roles text={now.role} /></span>
          </div>
        </div>
      )}
      {then && (
        <div className="flex gap-3">
          <span className="w-1 shrink-0 rounded-full bg-border-strong" aria-hidden />
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="type-label text-muted-foreground">Depois · {then.stage}</span>
            <span className="type-meta">Assina: {now && then.role === now.role && then.role.includes(" ou ") ? "os mesmos cargos" : <Roles text={then.role} />}</span>
          </div>
        </div>
      )}
    </section>
  )
}

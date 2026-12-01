import { useState } from "react"
import { ClockIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { maskTime, timeProblem } from "@/core/form"
import { TONE_TEXT } from "@/components/shell/Status"
import { useT } from "@/components/shell/i18n"

const pad = (n: number) => String(n).padStart(2, "0")
const HOURS = Array.from({ length: 24 }, (_, i) => pad(i))
const MINUTES = Array.from({ length: 12 }, (_, i) => pad(i * 5))

/**
 * A time of day typed as digits ("1430" shows "14:30", "143005" shows "14:30:05"). The value is the
 * text "HH:mm" or "HH:mm:ss" once it is a complete, valid time: a half-typed time stays only in the
 * field (it never replaces the saved answer); emptying the field clears it (undefined). "Agora" fills the (simulated) clock, still editable. The reason a time
 * is refused is said on screen, not only by a red border.
 *
 * `picker` mostra o relógio interativo (ícone dentro do campo, ou Alt+↓), como o calendário da data:
 * colunas de hora e de minuto num popover. Digitar continua valendo e mantém a mesma máscara/validação.
 */
export function TimeInput({ id, value, onChange, onProblem, seconds, now, picker, invalid, label, describedBy, className }: {
  id?: string; value: string | undefined; onChange: (v: string | undefined) => void
  /** Reports the visible draft's problem to dialogs that must block confirmation. */
  onProblem?: (problem: string | null) => void
  seconds: boolean
  /** Current time as "HH:mm:ss"; enables the "Agora" button. */
  now?: string
  /** Shows the interactive clock (hour/minute columns) inside the field, like the date's calendar. */
  picker?: boolean
  invalid?: boolean; label?: string; describedBy?: string; className?: string
}) {
  const { t } = useT()
  // What is on screen can be longer than a valid value (half typed), so it is kept here; the answer is not.
  const [draft, setDraft] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const shown = draft ?? value ?? ""
  const problem = draft !== null && draft !== "" ? timeProblem(draft, seconds) : null
  const errId = `${id ?? "time"}-err`
  const apply = (raw: string) => {
    const m = maskTime(raw, seconds)
    setDraft(m)
    onProblem?.(m ? timeProblem(m, seconds) : null)
    if (!m) onChange(undefined)
    else if (timeProblem(m, seconds) === null) onChange(m)
  }
  // Hora/minuto já escolhidos (do que está na tela), para destacar nas colunas do seletor.
  const parts = /^(\d{2}):(\d{2})/.exec(shown)
  const curH = parts?.[1] ?? ""
  const curM = parts?.[2] ?? ""
  const commit = (h: string, m: string) => {
    const ss = seconds ? `:${value && value.length >= 8 ? value.slice(6, 8) : "00"}` : ""
    setDraft(null); onProblem?.(null); onChange(`${h}:${m}${ss}`)
  }
  // Coluna limpa, sem barra de rolagem nativa (escondida): só as pílulas da hora/minuto.
  const column = (items: string[], sel: string, onPick: (v: string) => void, colLabel: string) => (
    <div role="listbox" aria-label={colLabel} className="flex max-h-48 w-14 flex-col gap-0.5 overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {items.map((it) => (
        <button key={it} type="button" role="option" aria-selected={it === sel} onClick={() => onPick(it)}
          ref={it === sel ? (el) => { if (open && el) el.scrollIntoView({ block: "center" }) } : undefined}
          className={cn("flex h-8 shrink-0 items-center justify-center rounded-md text-sm tabular-nums transition-colors", it === sel ? "bg-primary font-medium text-primary-foreground" : "hover:bg-muted")}>
          {it}
        </button>
      ))}
    </div>
  )
  const field = (
    <Input id={id} value={shown} inputMode="numeric" autoComplete="off" aria-label={label} aria-invalid={invalid || !!problem}
      aria-describedby={[describedBy ?? "", problem ? errId : ""].filter(Boolean).join(" ") || undefined}
      placeholder={seconds ? "hh:mm:ss" : "hh:mm"} maxLength={seconds ? 8 : 5}
      className={cn("min-h-11 min-w-0 bg-surface-row text-left tabular-nums md:min-h-9", picker ? "w-full pr-11 md:pr-9" : "w-32")}
      onKeyDown={picker ? (e) => { if (e.altKey && e.key === "ArrowDown") { e.preventDefault(); setOpen(true) } } : undefined}
      onChange={(e) => {
        const erasing = (e.nativeEvent as InputEvent).inputType?.startsWith("delete")
        // Deleting a separator would be undone by the mask: drop the digit before it instead.
        apply(erasing && e.target.value.length < shown.length && shown.endsWith(":") ? shown.slice(0, -2) : e.target.value)
      }}
      onBlur={() => {
        // With seconds, "0830" (hh:mm only) is a complete answer: it is saved as 08:30:00.
        if (seconds && draft && draft.length === 5 && timeProblem(draft, false) === null) { onChange(`${draft}:00`); onProblem?.(null); setDraft(null); return }
        setDraft((d) => (d && timeProblem(d, seconds) ? d : null))
      }} />
  )
  return (
    <div className={cn("flex min-w-0 flex-col gap-1", className)}>
      <div className="flex min-w-0 items-center gap-2">
        {picker ? (
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverAnchor asChild>
              <div className="relative w-40 min-w-0">
                {field}
                <Button type="button" variant="ghost" size="icon" aria-label={label ? t("ti.pickTimeFor", { label }) : t("ti.pickTime")} aria-expanded={open}
                  className="absolute inset-y-0 right-0 h-full w-11 text-muted-foreground hover:text-foreground md:w-9" onClick={() => setOpen((o) => !o)}>
                  <ClockIcon className="size-4" />
                </Button>
              </div>
            </PopoverAnchor>
            <PopoverContent align="start" collisionPadding={16} className="w-auto">
              <div className="flex gap-1">
                <div className="flex flex-col items-stretch gap-1.5">
                  <div className="text-center type-meta">{t("ti.hour")}</div>
                  {column(HOURS, curH, (h) => commit(h, curM || "00"), t("ti.hour"))}
                </div>
                <div className="w-px self-stretch bg-border/70" aria-hidden="true" />
                <div className="flex flex-col items-stretch gap-1.5">
                  <div className="text-center type-meta">{t("ti.minute")}</div>
                  {column(MINUTES, curM, (m) => commit(curH || "00", m), t("ti.minute"))}
                </div>
              </div>
            </PopoverContent>
          </Popover>
        ) : field}
        {now && (
          <Button type="button" variant="outline" className="min-h-11 md:min-h-9"
            onClick={() => { setDraft(null); onProblem?.(null); onChange(seconds ? now : now.slice(0, 5)) }}>{t("ti.now")}</Button>
        )}
      </div>
      {problem && <p id={errId} className={cn("type-meta", TONE_TEXT.stop)} role="status">{problem}</p>}
    </div>
  )
}

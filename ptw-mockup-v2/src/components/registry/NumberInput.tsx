import { useId, useState } from "react"
import { MinusIcon, PlusIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { formatNumberField, parseNumberText } from "@/core/form"
import { cn } from "@/lib/utils"
import { TONE_TEXT } from "@/components/shell/Status"
import { useT } from "@/components/shell/i18n"

/**
 * A number typed as it is read ("18" is 18, "20,9" is 20,9; "," or "." separates the decimals). While
 * typing, the text is a draft; the answer is saved as soon as the text is a valid number, and left
 * alone when it is refused (too many decimals, a comma in an integer field, a minus sign without
 * `negative`): the reason is said under the field. On leaving, the field shows the saved number
 * with thousands separators and fixed decimals. Empty means no answer. With `negative`, a ± button
 * flips the sign (phone keypads have no minus). No placeholder: a grey "0,0" reads as an answer.
 *
 * With `step`, it becomes the number field documented in the DS: menos (−) à esquerda, mais (+) à
 * direita e o número no centro, cada botão de altura cheia, separado por borda e recortado no raio do
 * campo; ↑/↓ no teclado também passam. A altura é a do próprio InputGroup do DS (40px, o Input padrão).
 */
export function NumberInput({ id, value, onChange, decimals, unit, negative, step, invalid, label, describedBy, className, disabled }: {
  id?: string; value: number | undefined; onChange: (v: number | undefined) => void
  decimals: number; unit?: string; negative?: boolean
  /** Passo das setas. Presente, o campo ganha os incrementadores do DS (e ↑/↓ no teclado). */
  step?: number
  invalid?: boolean; label?: string
  /** Ids of the lines that explain the field (allowed range, out-of-range message). */
  describedBy?: string; className?: string
  /** Desabilitado: campo e botões sem interação, cinza (ex.: janela "sem prazo máximo"). */
  disabled?: boolean
}) {
  const { t } = useT()
  const unitId = useId()
  const noteId = useId()
  // What is on screen while the field is being typed in; null when it just shows the saved value.
  const [draft, setDraft] = useState<string | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const u = unit?.trim()
  const saved = value === undefined ? "" : formatNumberField(value, decimals)
  const describedByAll = [u ? unitId : "", describedBy ?? "", problem ? noteId : ""].filter(Boolean).join(" ") || undefined
  // Digitação: o texto é rascunho; salva quando vira número válido, deixa quando é recusado.
  const onType = (raw: string) => {
    setDraft(raw)
    const r = parseNumberText(raw, decimals, !!negative)
    if (!r.ok) { setProblem(r.message); return }
    setProblem(null)
    onChange(r.value)
  }
  const note = problem && <p id={noteId} className={cn("type-meta", TONE_TEXT.stop)} role="status">{problem}</p>

  // Variante com setas: o número documentado do DS (InputGroup + incrementadores de altura cheia).
  if (step !== undefined) {
    const bump = (dir: 1 | -1) => {
      const next = Number(((value ?? 0) + dir * step).toFixed(decimals))
      setDraft(null); setProblem(null)
      onChange(!negative && next < 0 ? 0 : next)
    }
    // Botão lateral de altura cheia (menos/mais); desabilita o menos quando já está no zero sem negativo.
    const sideBtn = "flex h-full w-10 cursor-pointer items-center justify-center text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:bg-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-40 md:w-9"
    const atFloor = !negative && (value ?? 0) <= 0
    // No piso (campo vazio), o menos fica inativo só no visual: `disabled` real dispararia o `has-disabled`
    // do InputGroup e esmaeceria o campo todo. O esmaecer do grupo fica reservado ao `disabled` de verdade.
    const minusOff = disabled || atFloor
    // O 40% é só o caso vazio-habilitado; com o campo desabilitado quem esmaece é o grupo (has-disabled, 50%,
    // igual ao seletor de dias/horas ao lado), então os botões não somam opacidade e não ficam mais claros que ele.
    const minusDim = atFloor && !disabled
    return (
      <div className={cn("flex min-w-0 flex-col gap-1", className)}>
        <InputGroup className="min-w-0 bg-surface-row">
          {/* Menos à esquerda: altura cheia, separado por borda e recortado no raio do campo (padrão do DS). */}
          <InputGroupAddon align="inline-start" className="ml-0 h-full self-stretch overflow-hidden rounded-l-md border-r p-0 has-[>button]:ml-0">
            <button type="button" aria-label={t("ni.decrease")} aria-disabled={minusOff || undefined} onClick={() => { if (!minusOff) bump(-1) }} className={cn(sideBtn, minusOff && "pointer-events-none", minusDim && "opacity-40")}><MinusIcon className="size-3.5" /></button>
          </InputGroupAddon>
          <InputGroupInput
            id={id} value={draft ?? saved} inputMode="decimal" autoComplete="off" aria-label={label} disabled={disabled}
            aria-invalid={invalid || !!problem} aria-describedby={describedByAll}
            className="h-full text-center tabular-nums"
            onFocus={(e) => e.currentTarget.select()}
            onBlur={() => { if (!problem) setDraft(null) }}
            onChange={(e) => onType(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "ArrowUp") { e.preventDefault(); bump(1) }
              else if (e.key === "ArrowDown") { e.preventDefault(); bump(-1) }
            }} />
          {u && <InputGroupAddon align="inline-end" className="mr-0"><span className="type-body text-muted-foreground">{u}</span></InputGroupAddon>}
          {/* Mais à direita: mesma faixa de altura cheia, do outro lado. */}
          <InputGroupAddon align="inline-end" className="mr-0 h-full self-stretch overflow-hidden rounded-r-md border-l p-0 has-[>button]:mr-0">
            <button type="button" aria-label={t("ni.increase")} aria-disabled={disabled || undefined} onClick={() => { if (!disabled) bump(1) }} className={cn(sideBtn, disabled && "pointer-events-none")}><PlusIcon className="size-3.5" /></button>
          </InputGroupAddon>
        </InputGroup>
        {note}
      </div>
    )
  }

  return (
    <div className={cn("flex min-w-0 flex-col gap-1", className)}>
      <div className="flex min-w-0 items-center gap-2">
        {negative && (
          <Button type="button" variant="outline" size="icon" className="size-11 shrink-0 md:size-9" aria-label={t("ni.flipSign")}
            disabled={disabled || value === undefined || value === 0} onClick={() => { if (value !== undefined) { setDraft(null); setProblem(null); onChange(-value) } }}>±</Button>
        )}
        <Input id={id} value={draft ?? saved} inputMode="decimal" autoComplete="off" aria-label={label} aria-invalid={invalid || !!problem} disabled={disabled}
            aria-describedby={describedByAll}
            className="min-h-11 min-w-0 flex-1 bg-surface-row text-right tabular-nums md:min-h-9"
            onFocus={(e) => e.currentTarget.select()}
            onBlur={() => { if (!problem) setDraft(null) }}
            onChange={(e) => onType(e.target.value)} />
        {u && <span id={unitId} className="shrink-0 type-body text-muted-foreground">{u}</span>}
      </div>
      {note}
    </div>
  )
}

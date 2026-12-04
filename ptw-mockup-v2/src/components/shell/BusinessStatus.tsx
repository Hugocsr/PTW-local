import { useState } from "react"
import { CheckIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { STATUS_COLOR_HEX, STATUS_COLOR_NAME, STATUS_COLORS, type BusinessStatus } from "@/core/businessStatus"
import type { StatusColor, TypeDef } from "@/registry/types"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"

/**
 * SPEC 025 · the Status da PT chip: outline and dot in the status colour, text in `foreground`, never
 * filled, so it never reads as the state badge (`StateTag`, filled) nor as "Trabalho liberado".
 */
export function StatusChip({ type, muted, className }: { type: Pick<TypeDef, "label" | "color">; muted?: boolean; className?: string }) {
  const hex = muted ? STATUS_COLOR_HEX.cinza : STATUS_COLOR_HEX[type.color ?? "cinza"]
  return (
    <span className={cn("inline-flex max-w-full items-center gap-1.5 rounded-md border bg-background px-2 py-0.5 text-[0.8125rem] leading-5 font-medium text-foreground", muted && "text-muted-foreground", className)}
      style={{ borderColor: hex }}>
      <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ backgroundColor: hex }} />
      <span className="min-w-0 truncate">{type.label}</span>
    </span>
  )
}

/** The business status of a permit: the chips, "Último status:" in grey for a cancelada or expirada permit. */
export function BusinessStatusChips({ status, className, labelled = false }: { status: BusinessStatus | null | undefined; className?: string; /** The surrounding label already says "Último status": no prefix. */ labelled?: boolean }) {
  if (!status) return null
  const words = status.items.map((t) => t.label).join(", ")
  return (
    <span className={cn("flex min-w-0 flex-wrap items-center gap-1", className)} aria-label={`${status.last ? "Último status do processo" : "Status do processo"}: ${words}`} role="note">
      {status.last && !labelled && <span aria-hidden className="type-meta">Último status:</span>}
      {status.items.map((t) => <StatusChip key={t.id} type={t} muted={status.last} />)}
    </span>
  )
}

/** A colour swatch button that opens the palette (8 colours, no green nor red). */
export function StatusColorPicker({ value, name, disabled, onPick }: { value: StatusColor; name: string; disabled?: boolean; onPick: (c: StatusColor) => void }) {
  const [open, setOpen] = useState(false)
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" size="icon" className="size-11 shrink-0 md:size-9" disabled={disabled} aria-label={`Cor de ${name}: ${STATUS_COLOR_NAME[value]}`} title={`Cor: ${STATUS_COLOR_NAME[value]}`}>
          <span aria-hidden className="size-4 rounded-full" style={{ backgroundColor: STATUS_COLOR_HEX[value] }} />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-2">
        <ColorGrid value={value} onPick={(c) => { onPick(c); setOpen(false) }} />
      </PopoverContent>
    </Popover>
  )
}

/** The palette as a radio group (also used inline in "+ Novo status"). */
export function ColorGrid({ value, onPick }: { value: StatusColor; onPick: (c: StatusColor) => void }) {
  return (
    <div role="radiogroup" aria-label="Cor do status" className="grid grid-cols-4 gap-1">
      {STATUS_COLORS.map((c) => (
        <button key={c} type="button" role="radio" aria-checked={c === value} aria-label={STATUS_COLOR_NAME[c]} title={STATUS_COLOR_NAME[c]}
          onClick={() => onPick(c)}
          className={cn("grid size-11 place-items-center rounded-md hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:size-9", c === value && "ring-2 ring-ring")}>
          <span aria-hidden className="grid size-6 place-items-center rounded-full text-white" style={{ backgroundColor: STATUS_COLOR_HEX[c] }}>
            {c === value && <CheckIcon className="size-3.5" />}
          </span>
        </button>
      ))}
    </div>
  )
}

import { useRef, useState, type ReactNode } from "react"
import { ClipboardListIcon, HardHatIcon, KeyRoundIcon, LayersIcon, ListChecksIcon, LockOpenIcon, ReplaceIcon, SendIcon, ShieldCheckIcon, StampIcon, type LucideIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import type { StageKind } from "@/registry/types"

/** A stage as the picker draws it: its name and, for the mandatory ones, its kind (the icon). */
export interface ModelStage { name: string; kind?: StageKind }

/** What a person needs to choose a model: name, version, kinds of work, the stages it will go through. */
export interface ModelOption {
  id: string
  name: string
  version: number
  workTypes: string[]
  stages: ModelStage[]
  holdsEquipment: boolean
}

const SEARCH_FROM = 8

/** One icon per role in the flow (the name is free, SPEC 027: the icon follows the kind, never the name). */
const KIND_ICON: Record<StageKind | "escopo" | "livre", LucideIcon> = {
  escopo: ClipboardListIcon, solicitacao: SendIcon, emissao: StampIcon, aceite_campo: HardHatIcon,
  entrega: KeyRoundIcon, aceite_area: ShieldCheckIcon, livre: ListChecksIcon,
}

/** The road of a PT under this model: etapa 1 · Escopo, then each stage, as small boxes in order. */
export function StageFlow({ stages, className }: { stages: ModelStage[]; className?: string }) {
  const all: { name: string; icon: LucideIcon }[] = [{ name: "Escopo", icon: KIND_ICON.escopo }, ...stages.map((s) => ({ name: s.name, icon: KIND_ICON[s.kind ?? "livre"] }))]
  return <>
    <span className="sr-only">{all.length} etapas: {all.map((s) => s.name).join(", ")}</span>
    {/* Phone: the same road as one line of text (boxes would take four lines per card). */}
    <p aria-hidden className={cn("type-meta md:hidden", className)}>{all.map((s, i) => `${i + 1}.\u00a0${s.name}`).join(" › ")}</p>
    {/* Numbered boxes, no connectors: a line between boxes looks broken when the road wraps to a second line. */}
    <ol aria-hidden className={cn("hidden flex-wrap items-center gap-2 md:flex", className)}>
      {all.map((s, i) => <li key={`${s.name}${i}`} className="flex min-h-7 items-center gap-1.5 rounded-md border bg-surface-well px-2 py-1 type-meta text-foreground">
        <span className="font-semibold tabular-nums text-muted-foreground">{i + 1}</span>
        <s.icon className="size-3.5 shrink-0 text-muted-foreground" />{s.name}
      </li>)}
    </ol>
  </>
}

/**
 * The first decision of a Nova PT (it sets the stages, the places and assets accepted and who signs): one
 * card per active model, its kinds of work and its road of stages, so "how long will this be" is answered
 * before choosing. A search appears above eight models. Choosing only marks the card (WCAG 3.2.2).
 */
export function ModelPicker({ options, value, onChange, idPrefix = "mp" }: { options: ModelOption[]; value: string; onChange: (id: string) => void; idPrefix?: string }) {
  const [q, setQ] = useState("")
  const norm = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase()
  const shown = q ? options.filter((o) => norm(`${o.name} ${o.workTypes.join(" ")}`).includes(norm(q))) : options
  return (
    <div className="flex min-w-0 flex-col gap-3">
      {options.length > SEARCH_FROM && <Input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar modelo ou tipo de trabalho" aria-label="Buscar modelo" className="min-h-11 max-w-xl md:min-h-9" />}
      <RadioGroup value={value} onValueChange={onChange} aria-label="Modelo da PT" className="grid gap-3 lg:grid-cols-2">
        {shown.map((o) => {
          const id = `${idPrefix}-${o.id}`
          return (
            <label key={o.id} htmlFor={id} className={cn("flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border bg-background p-4 transition-[border-color,background-color] hover:border-primary has-focus-visible:border-ring has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
              value === o.id ? "border-primary bg-primary/5" : "border-border-strong")}>
              <RadioGroupItem id={id} value={o.id} className="mt-1" />
              <span className="flex min-w-0 flex-1 flex-col gap-3">
                <span className="flex flex-col gap-1">
                  <span className="type-section">{o.name} <span className="type-meta font-normal">v{o.version}</span></span>
                  {(o.workTypes.length > 0 || !o.holdsEquipment) && <span className="flex flex-wrap items-center gap-x-3 gap-y-1 type-meta">
                    {o.workTypes.length > 0 && <span>{o.workTypes.join(" · ")}</span>}
                    {!o.holdsEquipment && <span className="flex items-center gap-1"><LockOpenIcon className="size-3.5" aria-hidden />Não prende o equipamento</span>}
                  </span>}
                </span>
                <StageFlow stages={o.stages} />
              </span>
            </label>
          )
        })}
      </RadioGroup>
      {shown.length === 0 && <p className="type-meta">Nenhum modelo com “{q}”.</p>}
    </div>
  )
}

/**
 * The picker in a large dialog: how a Nova PT starts (before the wizard) and its "Trocar". `note` says what
 * changing loses. Without a model in use the way out is "Cancelar"; with one, "Manter o atual".
 */
export function ModelPickerDialog({ open, onOpenChange, options, current, title, description, note, confirm, onConfirm, focusAfter }: {
  open: boolean; onOpenChange: (open: boolean) => void; options: ModelOption[]; current?: string
  title: string; description: string; note?: (pick: string) => ReactNode; confirm: string; onConfirm: (id: string) => void
  /** Where focus goes on closing (opened without a trigger, it would fall to the page body): `confirmed` says how it closed. */
  focusAfter?: (confirmed: boolean) => HTMLElement | null
}) {
  const [pick, setPick] = useState(current ?? "")
  const [was, setWas] = useState(open)
  // Each opening starts from the model in use (or none).
  if (was !== open) { setWas(open); if (open) setPick(current ?? "") }
  const changed = !!pick && pick !== current
  const confirmed = useRef(false)
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90svh] flex-col gap-4 sm:max-w-5xl"
        onCloseAutoFocus={focusAfter ? (e) => { const el = focusAfter(confirmed.current); confirmed.current = false; if (el) { e.preventDefault(); el.focus() } } : undefined}>
        <DialogHeader className="pr-10"><DialogTitle>{title}</DialogTitle><DialogDescription>{description}</DialogDescription></DialogHeader>
        <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1 py-1"><ModelPicker idPrefix="mpd" options={options} value={pick} onChange={setPick} /></div>
        {changed && note?.(pick)}
        <DialogFooter className="sm:items-center">
          {!pick && <p className="type-meta sm:mr-auto">Escolha um modelo para começar.</p>}
          <Button variant="outline" className="min-h-11 md:min-h-9" onClick={() => onOpenChange(false)}>{current ? "Manter o atual" : "Cancelar"}</Button>
          <Button className="min-h-11 md:min-h-9" disabled={!changed} onClick={() => { confirmed.current = true; onConfirm(pick) }}>{confirm}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/**
 * The chosen model, above the request (it frames the whole PT): name, version, number of stages and
 * "Trocar" while the PT can still change model; `lockedWhy` says why it cannot (and the button stays out).
 */
export function ModelBar({ option, onChange, lockedWhy }: { option: ModelOption; onChange?: () => void; lockedWhy?: string }) {
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border bg-surface-well px-3 py-2">
      <LayersIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      <span className="min-w-0 flex-1 type-body">
        <span className="type-meta">Modelo: </span><strong className="font-semibold">{option.name}</strong>
        <span className="type-meta"> v{option.version} · {option.stages.length + 1} etapas{option.holdsEquipment ? "" : " · não prende o equipamento"}</span>
      </span>
      {onChange && !lockedWhy && <Button variant="ghost" size="sm" className="min-h-11 md:min-h-8" onClick={onChange}><ReplaceIcon data-icon="inline-start" />Trocar<span className="sr-only"> o modelo</span></Button>}
      {lockedWhy && <span className="basis-full type-meta">{lockedWhy}</span>}
    </div>
  )
}

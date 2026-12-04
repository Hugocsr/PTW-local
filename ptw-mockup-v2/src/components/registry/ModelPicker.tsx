import { useRef, useState, type KeyboardEvent, type ReactNode } from "react"
import { CheckIcon, ClipboardListIcon, ClockIcon, HardHatIcon, KeyRoundIcon, LayersIcon, ListChecksIcon, LockIcon, LockOpenIcon, ReplaceIcon, SearchIcon, SendIcon, ShieldCheckIcon, StampIcon, type LucideIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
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
  /** Prazo máximo da janela da PT, em horas; nulo = sem limite (template_version.max_window). */
  maxWindowHours: number | null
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
  const selected = options.find((o) => o.id === value)
  // Roving tabindex: só o item escolhido (ou o primeiro) é tabbable; as setas movem a escolha pela lista.
  const activeIdx = shown.findIndex((o) => o.id === value)
  const rovingIdx = activeIdx >= 0 ? activeIdx : 0
  const move = (e: KeyboardEvent, i: number) => {
    if (!["ArrowDown", "ArrowUp", "ArrowRight", "ArrowLeft"].includes(e.key)) return
    e.preventDefault()
    const dir = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : -1
    const next = shown[(i + dir + shown.length) % shown.length]
    onChange(next.id)
    requestAnimationFrame(() => document.getElementById(`${idPrefix}-${next.id}`)?.focus())
  }
  return (
    // Mestre-detalhe sem caixas: a lista à esquerda e o detalhe à direita, separados só por uma linha.
    // No celular empilha (lista e, abaixo, o detalhe), com a linha entre eles; a rolagem é a do corpo da modal.
    <div className="grid min-h-0 grid-cols-1 divide-y divide-border lg:h-full lg:grid-cols-[minmax(0,19rem)_minmax(0,1fr)] lg:divide-x lg:divide-y-0">
      <div className="flex min-h-0 min-w-0 flex-col">
        <div className="flex flex-col gap-3 px-6 pt-5 pb-3">
          {options.length > SEARCH_FROM && (
            // Busca no padrão do DS: lupa à esquerda e o campo com recuo para ela.
            <div className="relative">
              <SearchIcon aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar modelo ou tipo de trabalho" aria-label="Buscar modelo" className="min-h-11 pl-9 md:min-h-9" />
            </div>
          )}
          {/* Quantos modelos a lista mostra agora (acompanha a busca); role="status" avisa o leitor de tela ao filtrar. */}
          <p role="status" className="type-meta text-muted-foreground">{shown.length} {shown.length === 1 ? "modelo" : "modelos"}</p>
        </div>
        {/* Linhas, não caixas: cada modelo é uma linha (marcador · título+versão · descrição) e a divisória separa um do outro.
            O marcador é um círculo que mostra um check quando escolhido; dá para desmarcar, mas só um fica marcado por vez. */}
        <div role="radiogroup" aria-label="Modelo da PT" className="no-scrollbar flex min-h-0 flex-col divide-y divide-border lg:flex-1 lg:overflow-y-auto">
          {shown.map((o, i) => {
            const id = `${idPrefix}-${o.id}`
            const sel = value === o.id
            return (
              <button key={o.id} id={id} type="button" role="radio" aria-checked={sel} tabIndex={i === rovingIdx ? 0 : -1}
                onClick={() => onChange(sel ? "" : o.id)} onKeyDown={(e) => move(e, i)}
                className={cn("relative flex shrink-0 cursor-pointer items-start gap-3 px-6 py-4 text-left transition-colors outline-none hover:bg-muted/50 focus-visible:bg-muted/50",
                  // Selecionado: fundo suave e um tracinho azul na lateral esquerda.
                  sel && "bg-primary/5 hover:bg-primary/5 before:absolute before:inset-y-0 before:left-0 before:w-[3px] before:bg-primary")}>
                <span className={cn("mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border transition-colors",
                  sel ? "border-primary bg-primary text-primary-foreground" : "border-input bg-background")}>
                  {sel && <CheckIcon className="size-3" strokeWidth={3} aria-hidden />}
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  {/* Nome em uma linha (trunca); a versão fica ao lado e não some. O nome completo está no detalhe. */}
                  <span className="flex min-w-0 items-baseline gap-1.5">
                    <span className={cn("truncate type-field", sel && "font-semibold text-primary")}>{o.name}</span>
                    <span className="shrink-0 type-meta font-normal">v{o.version}</span>
                  </span>
                  <span className="truncate type-meta text-muted-foreground">{o.workTypes.length > 0 ? o.workTypes.join(" · ") : `${o.stages.length + 1} etapas`}</span>
                </span>
              </button>
            )
          })}
          {shown.length === 0 && <p className="px-6 py-4 type-meta">Nenhum modelo com “{q}”.</p>}
        </div>
      </div>
      <div className="scroll-thin min-h-0 px-6 py-6 lg:overflow-y-auto">
        {selected ? <ModelDetail o={selected} /> : (
          <div className="flex h-full min-h-48 flex-col items-center justify-center gap-4 px-6 text-center">
            {/* Vazio: um shape circular claro com o ícone dentro, title e subtítulo. */}
            <span className="grid size-16 place-items-center rounded-full border border-border bg-muted/40 text-muted-foreground/70" aria-hidden>
              <LayersIcon className="size-7" />
            </span>
            <div className="flex max-w-xs flex-col gap-1">
              <p className="type-field">Nenhum modelo selecionado</p>
              <p className="type-meta text-muted-foreground">Escolha um modelo à esquerda para ver as etapas e os detalhes aqui.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

/** A fact chip in the detail: an icon and a short phrase (etapas, reserva do equipamento). */
function Fact({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return <span className="inline-flex items-center gap-1.5 rounded-full border bg-card px-2.5 py-1 type-meta text-foreground"><Icon className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />{children}</span>
}

/** Prazo máximo da janela como texto curto: horas, ou dias quando é múltiplo exato de 24. */
function windowLabel(h: number): string {
  if (h % 24 === 0) { const d = h / 24; return `até ${d} ${d === 1 ? "dia" : "dias"}` }
  return `até ${h} h`
}

/** The right pane: everything the chosen model carries (version, kinds of work, equipment reserve, its stages). */
function ModelDetail({ o }: { o: ModelOption }) {
  // Toda PT começa pelo Escopo; depois vêm as etapas do modelo. Sem ícone: etapa é livre e pode não ter um.
  const stages = ["Escopo", ...o.stages.map((s) => s.name)]
  return (
    <div className="flex flex-col gap-6">
      {/* Título e fatos ficam juntos (grupo com respiro menor); as seções abaixo guardam o espaço maior. */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <h3 className="type-title">{o.name}</h3>
          <span className="rounded-full border bg-card px-2 py-0.5 type-meta tabular-nums text-muted-foreground">v{o.version}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <Fact icon={ListChecksIcon}>{stages.length} etapas</Fact>
          {/* Prazo máximo da janela da PT (quando o modelo tem limite): ajuda a dimensionar o trabalho. */}
          {o.maxWindowHours != null && <Fact icon={ClockIcon}>Janela {windowLabel(o.maxWindowHours)}</Fact>}
          {/* "Reserva o equipamento": uma PT aberta por equipamento (antes "prende"). */}
          <Fact icon={o.holdsEquipment ? LockIcon : LockOpenIcon}>{o.holdsEquipment ? "Reserva o equipamento" : "Não reserva o equipamento"}</Fact>
        </div>
      </div>
      {o.workTypes.length > 0 && (
        <section className="flex flex-col gap-2.5">
          <p className="type-label text-muted-foreground">Tipos de trabalho</p>
          <div className="flex flex-wrap gap-2">
            {/* Mesma pílula dos fatos (borda + fundo claro), só que sem ícone. */}
            {o.workTypes.map((w) => <span key={w} className="inline-flex items-center rounded-full border bg-card px-2.5 py-1 type-meta text-foreground">{w}</span>)}
          </div>
        </section>
      )}
      <section className="flex flex-col gap-2.5">
        <p className="type-label text-muted-foreground">Etapas</p>
        {/* Caixinhas numeradas, uma ao lado da outra, quebrando para baixo: a ordem é o número. */}
        <ol className="flex flex-wrap gap-2">
          {stages.map((name, i) => (
            <li key={`${name}${i}`} className="flex items-center gap-2 rounded-lg border border-border bg-card py-2 pr-3 pl-2">
              <span className="grid size-6 shrink-0 place-items-center rounded-md bg-primary-soft type-meta font-semibold tabular-nums text-primary" aria-hidden>{i + 1}</span>
              <span className="type-body">{name}</span>
            </li>
          ))}
        </ol>
      </section>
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
  // A nota de troca só existe no "Trocar o modelo" (e some quando nada se perde): sem ela, nenhuma faixa vazia.
  const noteNode = changed && note ? note(pick) : null
  const confirmed = useRef(false)
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* Altura fixa: a modal não muda de tamanho entre poucos e muitos modelos (a lista rola por dentro).
          Sem padding próprio: cada faixa (cabeçalho, corpo, rodapé) cuida da sua margem e das linhas que a delimitam. */}
      <DialogContent className="flex h-[min(90svh,44rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-5xl"
        onCloseAutoFocus={focusAfter ? (e) => { const el = focusAfter(confirmed.current); confirmed.current = false; if (el) { e.preventDefault(); el.focus() } } : undefined}>
        {/* Cabeçalho: uma linha o separa do corpo. */}
        <DialogHeader className="flex flex-col gap-1 border-b border-border px-6 py-5 pr-12"><DialogTitle>{title}</DialogTitle><DialogDescription>{description}</DialogDescription></DialogHeader>
        {/* No celular o corpo rola; de lg pra cima cada painel (lista / detalhe) rola por conta própria. */}
        <div className="min-h-0 flex-1 overflow-y-auto lg:overflow-hidden"><ModelPicker idPrefix="mpd" options={options} value={pick} onChange={setPick} /></div>
        {noteNode && <div className="border-t border-border px-6 py-3">{noteNode}</div>}
        {/* Rodapé: outra linha o delimita; a nota de troca, quando existe, fica logo acima. */}
        <DialogFooter className="mx-0 mb-0 border-t border-border px-6 py-4 sm:items-center">
          {!pick && <p className="type-meta sm:mr-auto">Escolha um modelo para começar.</p>}
          <Button variant="outline" size="lg" onClick={() => onOpenChange(false)}>{current ? "Manter o atual" : "Cancelar"}</Button>
          <Button size="lg" disabled={!changed} onClick={() => { confirmed.current = true; onConfirm(pick) }}>{confirm}</Button>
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

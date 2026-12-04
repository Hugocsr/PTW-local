import { useState, type ReactNode } from "react"
import { InfoTip } from "@/components/shell/InfoTip"
import { Collapsible, CollapsibleTrigger } from "@/components/ui/collapsible"
import { DisclosureButton, DisclosureContent } from "@/components/shell/DisclosureButton"
import { PropertyList } from "@/components/shell/Page"
import { useT } from "@/components/shell/i18n"
import { LocationIcon, AssetIcon } from "@/components/shell/TypeIcon"
import { BusinessStatusChips } from "@/components/shell/BusinessStatus"
import { businessStatus } from "@/core/businessStatus"
import { fmtWindowShort } from "@/core/permitFormat"
import type { StageView } from "@/core/permitView"
import type { SignPlan } from "@/core/signing"
import type { Permit } from "@/permit/types"
import { usePermits } from "@/permit/store"
import { label, locationPath, useRegistry } from "@/registry/store"
import type { Stage, TemplateVersion } from "@/registry/types"
import { useSim } from "@/sim/SimProvider"
import { PersonAvatar } from "../../registry/common"
import { ReadinessCard, type StageIssues } from "../../registry/TemplatesView"
import { ElectricalPanel } from "../ElectricalPanel"
import { EstadoAutorizacao } from "../state"
import type { ScopeDraft } from "../useScopeDraft"

/** Checks Enviar repeats from the scope (said under Escopo already) or that are not the requester's to fix. */
const SCOPE_CHECKS = ["server", "autor", "local", "ativos", "prazo"]

/** The facts of the PT, each once: what it is (Modelo), where (Local, Ativos), when (Janela), who (Equipe, Solicitante). */
export function WizardFacts({ d, permit, ver, rail, editingScope, canEdit, modelFixedWhy }: { d: ScopeDraft; permit: Permit | undefined; ver: TemplateVersion | undefined; rail: StageView[]; editingScope: boolean; /** The requester may still change the scope. */ canEdit: boolean; /** The requester's draft or returned PT: why the model can no longer change. */ modelFixedWhy?: string }) {
  const { state } = useRegistry()
  const sim = useSim()
  // While the scope is being written the facts follow the form; once sent they are the PT's own.
  const editing = !permit || (canEdit && d.autosave.touched)
  const locationId = editing ? d.locationId : permit.locationId
  const assetIds = editing ? d.assetIds : permit.assetIds
  const team = editing ? d.team : permit.team
  const path = locationPath(state.locations, locationId)
  const windowText = editing ? (d.startAt && d.endAt ? fmtWindowShort({ windowStart: d.startAt, windowEnd: d.endAt }) : "Não informado") : fmtWindowShort(permit)
  const people = Object.entries(team).flatMap(([roleId, ids]) => ids.map((id) => ({ key: `${roleId}:${id}`, name: state.people.find((p) => p.id === id)?.name ?? "Pessoa", role: label(state.roleTypes, roleId) })))
  const status = permit ? businessStatus(rail, state.statusTypes, { state: permit.state, serverDown: sim.serverDown }) : null
  const tpl = state.templates.find((t) => t.id === (permit?.templateId ?? d.templateId))
  // From xl the facts sit open beside the steps. Stacked above them (smaller screens) they start folded, so the
  // stage is reached without scrolling past them, but place, asset and window stay in one line under the title
  // (what whoever executes needs at a glance); the rest opens with the title.
  const wide = () => typeof window === "undefined" || window.matchMedia("(min-width: 1280px)").matches
  const [open, setOpen] = useState(wide)
  const brief = [path.at(-1)?.name, assetIds.map((a) => state.assets.find((s) => s.id === a)?.code).filter(Boolean).join(", "), editing && !(d.startAt && d.endAt) ? "" : windowText, permit ? `r${permit.revision}` : ""].filter(Boolean).join(" · ")
  // As on every other step, the side keeps the PT's summary; while the Escopo is written it fills in with the
  // form, and what is not chosen yet says so quietly (the form says what is required).
  const todo = (t: string) => <span className="text-muted-foreground">{t}</span>
  const items = [
    ...(status ? [{ label: status.last ? "Último status do processo" : "Status do processo", value: <BusinessStatusChips status={status} labelled />, wide: true }] : []),
    // Always shown once saved, as on the PT page: the revision (r1, r2: a Retomada makes a new one) and who asked.
    ...(permit ? [
      { label: "Revisão", value: <span className="tabular-nums">r{permit.revision}</span> },
      { label: "Solicitante", value: permit.authorId === sim.personId ? "Você" : state.people.find((p) => p.id === permit.authorId)?.name ?? "Não informado" },
    ] : []),
    ...([
      { label: "Modelo", value: tpl ? <span className="flex flex-col"><span className="flex items-center gap-1">{tpl.name}{ver ? ` v${ver.number}` : ""}{modelFixedWhy && <InfoTip label="Por que o modelo não muda" className="-my-3 md:-my-2">{modelFixedWhy}</InfoTip>}</span>{ver && !ver.holdsEquipment && <span className="type-meta">Não prende o equipamento</span>}</span> : "Não informado", wide: true },
      { label: "Local", value: path.length ? <span className="flex items-start gap-2"><LocationIcon id={locationId} className="mt-0.5" /><span className="min-w-0">{path.map((l, i) => i === path.length - 1 ? <strong key={l.id} className="font-semibold">{l.name}{l.code ? <span className="font-normal text-muted-foreground"> · {l.code}</span> : null}</strong> : <span key={l.id}>{l.name} › </span>)}</span></span> : todo(editing ? "A escolher" : "Não informado"), wide: true },
      { label: assetIds.length === 1 ? "Ativo" : "Ativos", value: assetIds.length ? <span className="flex flex-col">{assetIds.map((a) => { const x = state.assets.find((s) => s.id === a); return <span key={a} className="flex items-start gap-2"><AssetIcon id={a} className="mt-0.5" /><span className="min-w-0">{x ? `${x.code} · ${x.name}` : "Ativo não encontrado"}</span></span> })}</span> : todo(editing ? "A escolher" : "Não informado"), wide: true },
      { label: "Janela", value: editing && !(d.startAt && d.endAt) ? todo("A definir") : <span className="tabular-nums">{windowText}</span>, wide: true },
      { label: "Equipe", value: people.length ? <TeamList people={people} /> : todo(editing ? "A indicar" : "Sem equipe indicada"), wide: true },
    ]),
  ]
  if (!items.length) return null
  return (
    <Collapsible open={open} onOpenChange={setOpen} className="flex flex-col">
    <CollapsibleTrigger asChild>
      <DisclosureButton open={open} className="-mx-3 min-h-11 rounded-md px-3 md:min-h-9"><span className="flex min-w-0 flex-1 flex-col items-start">
        <span className="type-section">Dados da PT</span>
        {!open && !editingScope && brief && <span className="max-w-full truncate type-meta tabular-nums">{brief}</span>}
      </span></DisclosureButton>
    </CollapsibleTrigger>
    <DisclosureContent><div className="pt-4">
    <PropertyList flow items={items} />
    </div></DisclosureContent>
    </Collapsible>
  )
}

/** One person per line: avatar, then name over the cargo (aligned, easy to scan; never a run-on sentence). */
function TeamList({ people }: { people: { key: string; name: string; role: string }[] }) {
  return <ul className="flex flex-col gap-3">{people.map((p) => <li key={p.key} className="flex items-center gap-3">
    <PersonAvatar name={p.name} className="size-8 shrink-0" />
    <span className="flex min-w-0 flex-col"><span className="type-body font-medium">{p.name}</span><span className="type-meta">{p.role}</span></span>
  </li>)}</ul>
}

/** First in the side card (DESIGN.md: state before the facts): the PT's state, Agora / Depois, the electrical panel. */
export function WizardState({ permit, ver, subline, children }: { permit: Permit; ver: TemplateVersion; /** Replaces the state's own line (the return reason is said next to the Escopo). */ subline?: string; /** Agora / Depois (TurnCard). */ children?: ReactNode }) {
  const { formOf } = usePermits()
  const sim = useSim()
  return (
    // md to xl (panel above the steps): state and Agora / Depois side by side; from xl, one column beside the steps.
    <div className="grid gap-4 md:grid-cols-2 md:items-start xl:flex xl:flex-col xl:items-stretch">
      {/* A neutral (grey) state block reads as disabled: it stays white, with its border. */}
      <EstadoAutorizacao permit={permit} serverDown={sim.serverDown} now={sim.now} line={subline} className="[&.bg-st-neutral-surface]:bg-background" />
      {children}
      <div className="min-w-0 empty:hidden md:col-span-2"><ElectricalPanel permit={permit} ver={ver} form={formOf(permit, ver)} /></div>
    </div>
  )
}

/** While the requester can still change the PT: what is missing to send it, by stage. */
export function WizardStatus({ permit, plan, firstStage, canEdit, onScope }: {
  permit: Permit | undefined; plan: SignPlan | null; firstStage: Stage | undefined; canEdit: boolean; /** Etapa 1 open: its problems are under its fields and in the bar. */ onScope: boolean
}) {
  const { t } = useT()
  // Only what the Solicitação still needs and no field shows (the Escopo says its own under each field).
  const items = canEdit && !onScope && permit && plan ? plan.checks.filter((c) => !c.ok && !c.holder && !c.blocked && !SCOPE_CHECKS.includes(c.id)).map((c) => c.text) : []
  if (!items.length || !firstStage) return null
  const title = permit?.state === "devolvida" ? "Para reenviar, falta:" : t("wizard.readiness.title")
  return <ReadinessCard groups={[{ key: firstStage.id, n: 2, name: firstStage.name, items } satisfies StageIssues]} alarm={false} title={title} />
}

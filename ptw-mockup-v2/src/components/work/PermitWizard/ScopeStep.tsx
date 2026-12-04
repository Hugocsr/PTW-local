import { useState, type ReactNode } from "react"
import { CheckIcon, CircleAlertIcon, LockIcon, XIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Field, FieldLabel } from "@/components/ui/field"
import { RequiredLegend, RequiredMark } from "@/components/ui/required"
import { AssetIcon } from "@/components/shell/TypeIcon"
import { PanelCard } from "@/components/shell/Page"
import { StatusBadge, TONE_SOLID, TONE_TEXT } from "@/components/shell/Status"
import { eligiblePeople, NOBODY_ELIGIBLE, personIneligible } from "@/core/eligibility"
import { maxWindowText } from "@/core/windowLimit"
import type { ScopeField } from "@/core/draftScope"
import type { Permit } from "@/permit/types"
import { label, useRegistry } from "@/registry/store"
import { useSim } from "@/sim/SimProvider"
import { cn } from "@/lib/utils"
import { FormSectionHeader, SECTION_BLOCK } from "../../registry/FormFill"
import { DateInput } from "../../registry/DateInput"
import { TimeInput } from "../../registry/TimeInput"
import { PickList } from "../../registry/PickList"
import { StageNumber } from "../../registry/StageChip"
import { AssetTreePicker } from "../AssetTreePicker"
import { PlacePicker } from "../PlacePicker"
import { QrScanButton, QrScanDialog } from "../QrScanDialog"
import type { ScopeDraft } from "../useScopeDraft"
import { HolderText, type HolderLink } from "../HolderText"
import { ModelChoice } from "./ModelSwitch"
import { ScopeSummary } from "../ScopeSummary"

/** Etapa 1 · Escopo as a card, the same heading as the model stages below it (number, name). */
export function ScopeCard({ children, note, done }: { children: ReactNode; note?: ReactNode; /** PT enviada: o Escopo vira concluído, igual às etapas do modelo (check verde + selo). */ done?: boolean }) {
  return (
    <PanelCard aria-labelledby="wz-escopo">
      <header className="flex flex-col gap-1">
        <div className="flex min-h-11 flex-wrap items-center gap-x-2 gap-y-1 md:min-h-9">
          {done
            ? <span className={cn("grid size-8 shrink-0 place-items-center rounded-full text-background", TONE_SOLID.ok)} aria-hidden><CheckIcon className="size-4" /></span>
            : <StageNumber n={1} />}
          <h2 id="wz-escopo" className="type-title">Escopo</h2>
          {done && <StatusBadge tone="ok" icon={LockIcon}>Concluída</StatusBadge>}
        </div>
        {note && <p className="pl-10 type-meta">{note}</p>}
      </header>
      {children}
    </PanelCard>
  )
}

/** Each Escopo section sits in a very light grey block (24 px inside), its fields white on it: the sections read as separate groups. */
// A section: its heading on the card's white, then its fields in the grey block.
const SECTION = "flex flex-col gap-6"
const BODY = cn("flex flex-col gap-6 empty:hidden", SECTION_BLOCK)

/** One width for every Escopo field (service, place, assets, team): the form reads as one column, never a full-width box. */
const FIELD = "max-w-2xl"

/** A text that names an open PT holding the equipment: a block by another PT, not a mistake in the field. */
const isHeld = (t: string, holders: HolderLink[]) => holders.some((h) => t.includes(h.number))

/**
 * A real problem of a field, under it (icon + words; no alert role, so typing is not interrupted). A rule
 * problem is red; equipment held by another open PT is neutral with a lock (DESIGN.md · motivo do bloqueio),
 * with what to do about it.
 */
function Problem({ texts, holders = [], id }: { texts: string[]; holders?: HolderLink[]; /** The fields point here with aria-describedby. */ id?: string }) {
  if (!texts.length) return null
  return <div id={id} className="flex flex-col gap-1">{texts.map((t) => isHeld(t, holders)
    ? <p key={t} className={cn("flex items-start gap-1.5 type-meta font-medium", TONE_TEXT.attention)}><CircleAlertIcon className="mt-0.5 size-3.5 shrink-0" aria-hidden /><span><HolderText text={t} holders={holders} /> Desmarque este ativo para continuar: um equipamento só pode estar numa PT aberta.</span></p>
    : <p key={t} className={cn("flex items-start gap-1.5 type-meta font-medium", TONE_TEXT.stop)}><CircleAlertIcon className="mt-0.5 size-3.5 shrink-0" aria-hidden /><span><HolderText text={t} holders={holders} /></span></p>)}</div>
}

/** The scope being filled in (rascunho, or a PT returned to its requester): the same fields and rules as the Nova PT. */
export function ScopeEditor({ d }: { d: ScopeDraft }) {
  const { state } = useRegistry()
  const sim = useSim()
  const [query, setQuery] = useState("")
  const [scanning, setScanning] = useState(false)
  // A Nova PT opens on the model choice (a large dialog); closing it leaves this line to reopen it.
  const [choosing, setChoosing] = useState(true)
  const problemsOf = (f: ScopeField) => d.problems.filter((p) => p.field === f && p.kind === "problem").map((p) => p.text)
  // A field with a problem says so to assistive tech and in its border (Field data-invalid), pointing at the message.
  const bad = (f: ScopeField) => problemsOf(f).length > 0
  // A held asset is not a wrong answer: the field keeps its colour and the line under it says why.
  const ruleBad = (f: ScopeField) => problemsOf(f).some((t) => !isHeld(t, d.holders))
  const err = (f: ScopeField) => (bad(f) ? `wz-${f}-err` : undefined)
  const [sd, st] = d.start.split("T"), [ed, et] = d.end.split("T")
  return (
    <ScopeCard>
      {!d.templates.length && <p className="type-body">Ative uma versão em Modelos de PT para criar a primeira PT.</p>}
      {/* Without the server the form stays in view, locked: what was typed is kept and said to be unsaved. */}
      {sim.serverDown && d.autosave.unsaved && <p className={cn("flex items-start gap-1.5 type-body font-medium", TONE_TEXT.attention)}><CircleAlertIcon className="mt-0.5 size-4 shrink-0" aria-hidden />Alterações ainda não salvas: voltam a ser salvas com o servidor.</p>}
      {/* The model comes first: it sets the stages, the places and assets accepted and who signs. */}
      {!d.templateId ? (d.templates.length > 0 && (
        <section className="flex flex-col items-start gap-4" aria-labelledby="wz-model">
          <FormSectionHeader id="wz-model" title="Qual é o trabalho?" description="Escolha o modelo da PT para começar. Ele define as etapas, os locais e ativos aceitos e quem assina." />
          <Button id="wz-choose-model" className="min-h-11 md:min-h-9" onClick={() => setChoosing(true)}>Escolher o modelo</Button>
          <ModelChoice d={d} state={state} open={choosing} onOpenChange={setChoosing} />
        </section>)
      ) : (
      <fieldset disabled={sim.serverDown} className="flex min-w-0 flex-col gap-14">
        <section className={SECTION} aria-labelledby="wz-servico">
          <FormSectionHeader id="wz-servico" title="O serviço" description="O que será feito, em poucas palavras." />
          <div className={BODY}>
          <Field data-invalid={bad("servico") || undefined}><FieldLabel htmlFor="wz-scope">Serviço<RequiredMark /></FieldLabel><Textarea id="wz-scope" aria-invalid={bad("servico") || undefined} aria-describedby={err("servico")} value={d.scope} onChange={(e) => d.setScope(e.target.value)} maxLength={500} rows={3} className={FIELD} placeholder="Descreva o trabalho em poucas palavras" /></Field>
        </div>
        </section>

        <section className={SECTION} aria-labelledby="wz-local">
          {/* The QR reading fills the place and the asset at once: a shortcut for the whole section, so it sits by its title. */}
          <FormSectionHeader id="wz-local" title="Local e ativos" description="Onde o trabalho acontece e em quais equipamentos. O QR Code do ativo escolhe os dois de uma vez."
            aside={<QrScanButton onClick={() => setScanning(true)} disabled={!d.version} />} />
          <div className={BODY}>
          <div className={FIELD}><PlacePicker id="wz-location" value={d.locationId} places={d.places} locationTypeIds={d.version?.locationTypeIds ?? []} assetTypeIds={d.version?.assetTypeIds ?? []} disabled={!d.version} invalid={bad("local")} describedBy={err("local")}
            onChange={(v) => { d.setLocationId(v); d.setAssetIds([]) }} onPickAsset={(asset, placeId) => { d.setLocationId(placeId); d.setAssetIds([asset.id]) }} /></div>
          <QrScanDialog open={scanning} onOpenChange={setScanning} modelName={d.template?.name} assetTypeIds={d.version?.assetTypeIds ?? []} locationTypeIds={d.version?.locationTypeIds ?? []} counts={d.places.counts}
            locationId={d.locationId} assetIds={d.assetIds}
            onAdd={(asset, placeId) => { if (placeId === d.locationId) d.setAssetIds((ids) => (ids.includes(asset.id) ? ids : [...ids, asset.id])); else { d.setLocationId(placeId); d.setAssetIds([asset.id]) } }} />
          {d.locationId ? <Field className={FIELD} role="group" aria-labelledby="wz-assets-l" aria-describedby={err("ativos")} data-invalid={ruleBad("ativos") || undefined}>
            <FieldLabel id="wz-assets-l" asChild><span>Ativos<RequiredMark /></span></FieldLabel>
            <Input id="wz-assets" aria-label="Buscar ativo" type="search" placeholder="Buscar por código ou nome" value={query} onChange={(e) => setQuery(e.target.value)} className="min-h-11 md:min-h-9" />
            {/* The tree marks what is chosen; the list only while a search could hide a chosen asset. */}
            {d.assetIds.length > 0 && query.trim() && <ul className="flex flex-col gap-1">{d.assetIds.map((assetId) => { const a = state.assets.find((x) => x.id === assetId); return <li key={assetId} className="flex items-center gap-2 type-body"><AssetIcon id={assetId} /><span className="min-w-0 flex-1 break-words">{a ? `${a.code} · ${a.name}` : "Ativo selecionado"}</span><Button type="button" variant="ghost" size="icon" className="size-11 md:size-9" aria-label={`Remover ${a?.code ?? "ativo"}`} onClick={() => d.setAssetIds((ids) => ids.filter((x) => x !== assetId))}><XIcon /></Button></li> })}</ul>}
            <AssetTreePicker id="wz-asset-tree" heldBy={d.heldBy} locationId={d.locationId} query={query} selected={d.assetIds} assetTypeIds={d.version?.assetTypeIds ?? []}
              onToggle={(assetId, checked) => d.setAssetIds((ids) => checked ? (ids.includes(assetId) ? ids : [...ids, assetId]) : ids.filter((x) => x !== assetId))} />
            <Problem id="wz-ativos-err" texts={problemsOf("ativos")} holders={d.holders} />
          </Field> : <p className="type-meta">Escolha o local para ver os ativos dele.</p>}
          <Problem id="wz-local-err" texts={problemsOf("local")} />
        </div>
        </section>

        <section className={SECTION} aria-labelledby="wz-janela">
          <FormSectionHeader id="wz-janela" title="Janela de execução" description="Quando o trabalho começa e termina." />
          <div className={BODY}>
          {/* Each end is date (with calendar and "Hoje") beside the time; the two ends sit side by side where they fit. */}
          <div className="flex flex-col gap-6 lg:flex-row lg:gap-10">
            <Field role="group" aria-labelledby="wz-start-l" aria-describedby={err("janela")} data-invalid={bad("janela") || undefined}><FieldLabel id="wz-start-l" asChild><span>Início<RequiredMark /></span></FieldLabel>
              <div className="flex flex-wrap gap-2"><DateInput id="wz-start" invalid={bad("janela")} describedBy={err("janela")} label="Data de início" value={sd} today={sim.today} onChange={(v) => d.setStart(`${v ?? ""}T${st ?? ""}`)} /><TimeInput invalid={bad("janela")} describedBy={err("janela")} label="Hora de início" seconds={false} picker value={st} onChange={(v) => d.setStart(`${sd ?? ""}T${v ?? ""}`)} /></div>
            </Field>
            <Field role="group" aria-labelledby="wz-end-l" aria-describedby={err("janela")} data-invalid={bad("janela") || undefined}><FieldLabel id="wz-end-l" asChild><span>Fim<RequiredMark /></span></FieldLabel>
              <div className="flex flex-wrap gap-2"><DateInput id="wz-end" invalid={bad("janela")} describedBy={err("janela")} label="Data de fim" value={ed} today={sim.today} rangeFrom={sd} onChange={(v) => d.setEnd(`${v ?? ""}T${et ?? ""}`)} /><TimeInput invalid={bad("janela")} describedBy={err("janela")} label="Hora de fim" seconds={false} picker value={et} onChange={(v) => d.setEnd(`${ed ?? ""}T${v ?? ""}`)} /></div>
            </Field>
          </div>
          {d.version?.maxWindowHours && !problemsOf("janela").length ? <p className="type-meta">Prazo máximo deste modelo: {maxWindowText(d.version.maxWindowHours)}.</p> : null}
          <Problem id="wz-janela-err" texts={problemsOf("janela")} />
          {/* Not a block (no new rule): a draft left for days says so before Enviar or the Aceite refuse it. */}
          {d.endAt && !problemsOf("janela").length && Date.parse(d.endAt) < Date.parse(sim.now) && <p className={cn("flex items-start gap-1.5 type-meta font-medium", TONE_TEXT.attention)}><CircleAlertIcon className="mt-0.5 size-3.5 shrink-0" aria-hidden />O fim da janela já passou: ajuste antes de enviar.</p>}
        </div>
        </section>

        {d.roleIds.length > 0 && <section className={SECTION} aria-labelledby="wz-equipe">
          {/* Without a place nobody can be offered (SPEC 015): the subtitle says so, not one empty picker per cargo. */}
          <FormSectionHeader id="wz-equipe" title="Equipe" description={!d.placePath ? "Escolha o local para indicar a equipe: só quem pode atuar nele aparece na lista." : `Quem executa o trabalho. Só quem pode atuar em ${d.locationName || "este local"} aparece na lista.`} />
          <div className={BODY}>
          {d.placePath && <>
          <div className={cn("grid gap-x-6 gap-y-8 md:grid-cols-2", FIELD)}>
          {d.roleIds.map((roleId) => {
            const chosen = d.team[roleId] ?? []
            const roleName = label(state.roleTypes, roleId)
            // SPEC 015: only who the rule accepts for this cargo at this place; a chosen person who stopped qualifying stays, flagged.
            const offer = d.placePath ? eligiblePeople(state.people, roleId, d.placePath, sim.today, sim.now) : []
            const options = [...offer, ...chosen.map((id) => state.people.find((p) => p.id === id)).filter((p): p is NonNullable<typeof p> => !!p && !offer.includes(p))].map((p) => {
              const bad = d.placePath ? personIneligible(p, roleId, d.placePath, sim.today, sim.now) : null
              return { id: p.id, label: p.name, ...(bad ? { note: `não elegível: ${bad}`, noteTone: "stop" as const } : {}) }
            })
            return <div key={roleId} className="min-w-0"><PickList label={roleName} ariaLabel={`Equipe: ${roleName}`} options={options} value={chosen} addLabel="Adicionar pessoa" invalid={bad("equipe")} describedBy={err("equipe")}
              onChange={(ids) => d.setTeam((t) => ({ ...t, [roleId]: ids }))}
              empty={offer.length === 0 ? NOBODY_ELIGIBLE : ""} /></div>
          })}
          </div></>}
          <Problem id="wz-equipe-err" texts={problemsOf("equipe")} />
        </div>
        </section>}
      </fieldset>
      )}
      <RequiredLegend />
    </ScopeCard>
  )
}

/** The scope once it can no longer change: the same data as text, each once. */
export function ScopeView({ permit, why }: { permit: Permit; why?: string }) {
  return <ScopeCard note={why} done={!!permit.number}><ScopeSummary permit={permit} /></ScopeCard>
}

import { Fragment, useEffect, useRef, useState } from "react"
import { ClipboardClockIcon, FileTextIcon, PrinterIcon, Trash2Icon, UserRoundGroupIcon, WorkflowIcon } from "lucide-react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Page, PageHeader, PanelCard, SidePanel } from "@/components/shell/Page"
import { EmptyState } from "@/components/shell/EmptyState"
import { saveLabel } from "@/core/draftSave"
import { permitName } from "@/core/permitFormat"
import { awaitsResume, resumeCandidates, STOPPABLE } from "@/core/stopResume"
import type { Permit } from "@/permit/types"
import { usePermits } from "@/permit/store"
import { useRegistry } from "@/registry/store"
import { useSim } from "@/sim/SimProvider"
import { AttachmentOpenContext } from "@/audit/attachmentOpen"
import { TONE_BLOCK, TONE_TEXT } from "@/components/shell/Status"
import { Undo2Icon } from "lucide-react"
import { cn } from "@/lib/utils"
import { RailArrows, RailFades, RailLine, RailProgress, StageChip, useRailScroll, type StageChipStatus } from "../../registry/StageChip"
import { TurnCard } from "@/components/shell/TurnCard"
import { progressOf, turnOf, type Turn } from "@/core/turn"
import { label } from "@/registry/store"
import { isFinalState } from "@/core/permitView"
import { History, Team } from "../PermitDetailView"
import { DOWN_SAVE_NOTE, DownBanner } from "../state"
import { isStopped, StoppedBand } from "../StoppedBand"
import { usePermitAccess } from "../usePermitAccess"
import { navigate } from "../nav"
import { PermitSheet } from "../PermitSheet"
import { useScopeDraft } from "../useScopeDraft"
import { ModelSwitch } from "./ModelSwitch"
import { ScopeEditor, ScopeView } from "./ScopeStep"
import { StageStep } from "./StageStep"
import { usePermitPlan } from "./usePermitPlan"
import { WizardActions, type WizardStep } from "./WizardActions"
import { WizardFacts, WizardState, WizardStatus } from "./WizardSide"

/** The stages every model has (SPEC 027), named as the defaults; shown until a model is chosen. */
const SKELETON = ["Solicitação", "Emissão", "Aceite no campo", "Entrega", "Aceite da área"]

/** "PT completa": every stage reached, read in one scroll (who issues or accepts checks the earlier ones, as on paper). */
// Cada aba com seu ícone: Etapas = Workflow (o mesmo da aba Etapas do Modelo); os outros três repetem o ícone do próprio empty state.
const TABS = [["etapas", "Etapas", WorkflowIcon], ["completa", "PT completa", FileTextIcon], ["equipe", "Equipe", UserRoundGroupIcon], ["historico", "Histórico", ClipboardClockIcon]] as const

/**
 * One page for the whole life of a PT, from the first field to the end: the rail of its steps (1 · Escopo,
 * then the model's stages), the step open below, the facts and the state at the side and one action bar.
 * Forward opens only once the step before is complete; any step already reached opens again, editable
 * while it may change, read-only after.
 */
export function WizardBody({ permit, tab: tabIn, startTemplate }: { permit: Permit | undefined; tab?: string; /** Modelo escolhido na modal de abertura (#nova-pt), para a nova PT já começar com ele. */ startTemplate?: string }) {
  const { state } = useRegistry()
  const store = usePermits()
  const sim = useSim()
  const [createdId, setCreatedId] = useState<string | null>(null)
  // The address names the draft once it exists (reloading opens it); the page itself stays.
  const d = useScopeDraft(permit, permit ? undefined : (id) => { setCreatedId(id); window.history.replaceState(window.history.state, "", `${window.location.pathname}${window.location.search}#pt/${id}/etapas`) }, startTemplate)
  const live = permit ?? store.permits.find((p) => p.id === createdId)
  const ver = live ? state.templates.find((t) => t.id === live.templateId)?.versions.find((v) => v.id === live.versionId) : d.version
  const stages = ver?.stages ?? []
  const firstStage = stages[0]
  const tpl = live ? state.templates.find((t) => t.id === live.templateId) : d.template
  const { rail, plan, myStage, submit } = usePermitPlan(live, live ? ver : undefined)
  const canEdit = !live || (live.authorId === sim.personId && submit)
  const scopeDone = !canEdit || !!live?.number || d.complete
  const resumers = live && ver && awaitsResume(live) ? resumeCandidates(live, ver, state.people, state.locations, sim.today, sim.now) : []
  const me = state.people.find((x) => x.id === sim.personId)
  // Agora / Depois: who acts now and the stage after; before the first save, the requester on the Escopo.
  const turn: Turn = live ? turnOf(live, rail, state.people, (id) => label(state.roleTypes, id), sim.personId, resumers)
    : { now: { stageId: null, stage: "Escopo", action: "Preenche", who: me ? [{ id: me.id, name: me.name }] : [], role: "Solicitante", nobody: null }, then: firstStage ? { stageId: firstStage.id, stage: firstStage.name, role: "Solicitante" } : null }
  // Only a PT opened as such is an access; the draft this page just created is not (no "abriu a PT").
  const openedFile = usePermitAccess(permit?.id, permit)
  const [wanted, setOpen] = useState(() => !live || (canEdit && !scopeDone) ? "escopo" : canEdit ? firstStage?.id ?? "escopo" : myStage ?? (isFinalState(live.state) ? undefined : rail.find((r) => r.status === "atual")?.stage.id) ?? [...rail].reverse().find((r) => r.status === "feita")?.stage.id ?? "escopo")
  // The tab lives in the address (a link from the Auditoria or a reload opens it); changing it adds no history entry.
  const [tab, setTabState] = useState(() => (TABS.some(([k]) => k === tabIn) ? tabIn! : "etapas"))
  const setTab = (t: string) => { if (t === tab) return; setTabState(t); if (live?.number) navigate(`pt/${live.id}/${t}`, { replace: true }) }
  // An unknown tab in the address is rewritten (invalid addresses are normalized), with no history entry.
  useEffect(() => { if (tabIn && !TABS.some(([k]) => k === tabIn) && live?.number) navigate(`pt/${live.id}/etapas`, { replace: true }) }, [tabIn, live?.id, live?.number])
  const [discarding, setDiscarding] = useState(false)
  // Leaving the Escopo saves it first: the stages and the send read the saved PT.
  const go = async (key: string) => {
    if (open === "escopo" && key !== "escopo" && canEdit && d.autosave.unsaved && !(await d.autosave.flush())) return
    setOpen(key)
  }
  const [blank, setBlank] = useState(false)
  // Printing never shows the screen: the PT prints as its paper form (PermitSheet), filled or blank.
  const print = (asBlank = false) => { setBlank(asBlank); setTimeout(() => window.print(), 150) }

  // While the requester writes, only the Solicitação is in play; once sent, the rail is the PT's own.
  const ended = !!live && isFinalState(live.state)
  const railStatus = (id: string): StageChipStatus => { const s = rail.find((r) => r.stage.id === id)?.status ?? "futura"; return ended && s === "atual" ? "pulada" : s }
  const statusOf = (id: string): StageChipStatus => canEdit ? (id === firstStage?.id && scopeDone ? "atual" : "futura") : railStatus(id)
  const locked = canEdit && !scopeDone
  // Returned: the stage it was returned from stays marked (its signatures still stand until the resend).
  const returnedAt = live?.state === "devolvida" ? rail.find((r) => r.status === "atual")?.stage : undefined
  const chips = [
    { key: "escopo", n: 1, name: "Escopo", status: (scopeDone ? "feita" : "atual") as StageChipStatus, meta: scopeDone ? "Concluída" : "Em preenchimento", disabled: false },
    ...stages.map((st, i) => {
      if (st.id === returnedAt?.id && st.id !== firstStage?.id) return { key: st.id, n: i + 2, name: st.name, status: "devolvida" as StageChipStatus, meta: "Devolvida aqui", disabled: locked }
      // A finished PT (encerrada, cancelada) has no stage in progress: where it stopped reads as not done.
      const status = statusOf(st.id)
      const interrupted = ended && rail.find((r) => r.stage.id === st.id)?.status === "atual"
      const meta = locked ? "Conclua o Escopo" : status === "feita" ? "Concluída" : status === "pulada" ? (interrupted ? "Interrompida" : "Não feita")
        : status === "atual" ? (sim.serverDown ? "Sem confirmação" : st.id === myStage ? "Sua vez" : turn.now?.stageId === st.id ? "Aguardando assinatura" : "Em andamento") : "Ainda não chegou"
      // A stage not reached yet is shown (the road ahead) but does not open: there is nothing in it yet.
      return { key: st.id, n: i + 2, name: st.name, status, meta, disabled: locked || status === "futura" }
    }),
  ]
  // Before a model is chosen: the stages every model has, dashed, so the person sees the road ahead (the
  // model may add others); they become the model's own stages once it is chosen.
  if (!stages.length) chips.push(...SKELETON.map((name, i) => ({ key: `esqueleto-${i}`, n: i + 2, name, status: "futura" as StageChipStatus, meta: "Definida pelo modelo", disabled: true })))
  const steps: WizardStep[] = chips.filter((c) => !c.key.startsWith("esqueleto-")).map((c) => ({ key: c.key, name: c.name, disabled: c.disabled }))
  const progress = progressOf(chips.map((c) => (c.status === "devolvida" ? "futura" : c.status)))
  const currentChip = chips.find((c) => c.status === "atual")
  const skipped = chips.filter((c) => c.status === "pulada").length
  // A step that is gone or locked (model changed, scope reopened) falls back to Escopo instead of an empty page.
  const open = chips.some((c) => c.key === wanted && !c.disabled) ? wanted : "escopo"
  // Changing step brings the rail back into view and moves focus to the new step's title, so the person sees
  // (and a screen reader says) where they are now; the first render leaves the page where it opens.
  const railRef = useRef<HTMLElement>(null)
  const railScroll = useRailScroll(railRef, chips.length)
  const shown = useRef(open)
  useEffect(() => {
    if (shown.current === open) return
    shown.current = open
    railRef.current?.closest<HTMLElement>("[data-rail]")?.scrollIntoView({ block: "start", behavior: "smooth" })
    const title = document.getElementById(open === "escopo" ? "wz-escopo" : `pf-${open}`)
    if (title) { title.setAttribute("tabindex", "-1"); title.focus({ preventScroll: true }) }
  }, [open])
  // A long rail scrolls sideways to the open stage, after layout (never the page itself): on opening and on each change.
  useEffect(() => {
    const nav = railRef.current
    if (!nav) return
    const align = () => {
      const cur = nav.querySelector<HTMLElement>("[aria-current=step]")?.closest("li")
      if (!cur) return
      // Medido na tela: a posição de encaixe de um card é a borda esquerda dele menos o scroll-pl-1 (4px).
      const n = nav.getBoundingClientRect(), pad = 4
      const snapOf = (el: Element) => Math.max(0, el.getBoundingClientRect().left - n.left + nav.scrollLeft - pad)
      // Encosta a etapa atual na esquerda (card inteiro). No fim do trilho, onde ela não alcança a esquerda, para no
      // último encaixe de card que cabe: assim o card mais à esquerda nunca fica cortado no meio das letras.
      const maxReach = nav.scrollWidth - nav.clientWidth
      const curSnap = snapOf(cur)
      const fit = [...nav.querySelectorAll<HTMLElement>("li:has(button)")].map(snapOf).filter((x) => x <= maxReach + 1)
      const target = curSnap <= maxReach ? curSnap : Math.max(0, ...fit)
      // Instantâneo: evita corrida entre a animação e o snap quando a largura muda no load (barra lateral recolhendo).
      if (Math.abs(nav.scrollLeft - target) > 1) nav.scrollTo({ left: target, behavior: "auto" })
    }
    // Realinha ao abrir/trocar de etapa, no próximo quadro e quando o trilho muda de largura (ex.: a barra lateral
    // recolhe e o navegador trava o scroll no limite, cortando o card da esquerda).
    const id = requestAnimationFrame(align)
    const late = setTimeout(align, 80)
    const ro = new ResizeObserver(() => requestAnimationFrame(align))
    ro.observe(nav)
    return () => { cancelAnimationFrame(id); clearTimeout(late); ro.disconnect() }
  }, [open, chips.length, tab])
  const openStage = stages.find((s) => s.id === open)
  const saving = canEdit && (!live || d.autosave.touched || d.autosave.state.kind !== "idle")
  const meta = <span className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
    <span className={live?.number ? "type-data-title text-foreground" : "type-section text-foreground"}>{live ? live.number ?? "Rascunho" : "Rascunho"}</span>
    <span role="status" aria-live={d.autosave.state.kind === "saving" ? "off" : "polite"} className={cn("type-meta", ["error", "offline", "blocked"].includes(d.autosave.state.kind) && saving && TONE_TEXT.stop)}>
      {saving ? <>{live && "· "}{saveLabel(d.autosave.state, d.autosave.missing) || (live ? "Salvo" : "")}</> : ""}
    </span>
  </span>

  // Above the step and the side card (both change with the stage): the page's own navigation, full width, in its
  // own white block (three blocks: rail, step, side card).
  const rail_ = (
    <div data-rail className="flex min-w-0 scroll-mt-24 flex-col gap-2 rounded-2xl border bg-card p-6 shadow-elev-2 max-md:p-4">
    <div className="flex items-center justify-between gap-2">
    {live && isFinalState(live.state) ? <p className="type-meta tabular-nums"><span className="font-medium text-foreground">{progress.done} de {progress.total} {progress.done === 1 ? "concluída" : "concluídas"}</span>{skipped > 0 && ` · ${skipped} não ${skipped === 1 ? "feita" : "feitas"}`}</p>
      : stages.length ? <RailProgress n={progress.n} total={progress.total} done={progress.done} current={currentChip?.name} />
      : <p className="type-meta"><span className="font-medium text-foreground">Etapa 1 · Escopo</span> · as próximas etapas vêm do modelo escolhido</p>}
    <RailArrows {...railScroll} />
    </div>
    <div className="relative">
    {/* snap pela borda: a etapa encaixa pela esquerda e nenhum card para cortado no meio das letras (as setas levam às demais). */}
    <nav ref={railRef} aria-label="Etapas da PT" className="no-scrollbar -mx-1 snap-x snap-mandatory scroll-pl-1 scroll-pr-1 overflow-x-auto px-1 pt-1 pb-1">
      {/* Every stage fits: the chips share the whole width (no empty end); more than fit: the rail scrolls (arrows). */}
      <ol className="flex w-max min-w-full items-stretch">
        {chips.map((c, i) => <Fragment key={c.key}>
          {i > 0 && <RailLine done={c.status === "feita" && chips[i - 1].status === "feita"} />}
          <StageChip fill n={c.n} name={c.name} meta={c.meta} status={c.status} on={open === c.key} disabled={c.disabled} onClick={() => { setTab("etapas"); void go(c.key) }} />
        </Fragment>)}
      </ol>
    </nav>
    {/* Só o fade da direita: a etapa atual encosta na esquerda (sem corte), então não há card a esmaecer ali; a seta ‹ indica as anteriores. */}
    <RailFades edges={{ left: false, right: railScroll.edges.right }} from="from-card" />
    </div>
    </div>
  )
  const returnNote = live?.state === "devolvida" && canEdit && (open === "escopo" || open === firstStage?.id)
    ? <div role="note" className={cn("flex items-start gap-2 rounded-lg border px-3 py-2 type-body", TONE_BLOCK.attention)}>
        <Undo2Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
        <span><strong className="font-semibold">Devolvida{returnedAt ? ` na etapa ${returnedAt.name}` : ""}</strong>{live.note ? `: ${live.note}` : "."} Ajuste o que for preciso e reenvie.</span>
      </div> : null
  const step = open === "escopo"
    ? (canEdit ? <ScopeEditor d={d} /> : live ? <ScopeView permit={live} why={live.state === "rascunho" || live.state === "devolvida" ? "Só o solicitante altera o Escopo." : "Já enviada: para mudar estes dados, a PT precisa ser devolvida."} /> : null)
    : live && ver && openStage ? <StageStep key={openStage.id} permit={live} ver={ver} stage={openStage} n={stages.indexOf(openStage) + 2} status={statusOf(openStage.id) as Exclude<StageChipStatus, "devolvida">} view={rail.find((r) => r.stage.id === openStage.id)}
      editing={openStage.id === myStage && !!plan && !plan.sealed && !sim.serverDown} /> : null

  return (
    // flex-1: a página do wizard ocupa toda a altura disponível, para a ActionBar (mt-auto) encostar sempre no rodapé.
    <Page className="flex-1">
      {live && ver && tpl && <PermitSheet permit={live} form={store.formOf(live, ver) ?? { sections: [] }} rail={rail} registry={state} tplName={`${tpl.name} v${ver.number}`} versionNumber={ver.number}
        printedBy={state.people.find((x) => x.id === sim.personId)?.name ?? "—"} now={sim.now} url={`${window.location.origin}/#pt/${live.id}`} blank={blank} />}
      <Tabs value={tab} onValueChange={setTab} className="contents print:hidden">
      {live && isStopped(live, sim.serverDown) && <StoppedBand permit={live} today={sim.today} />}
      {/* Abas sempre no topo (rascunho incluso), encostadas na base da faixa do cabeçalho. */}
      <PageHeader title={(live?.scope || d.scope.trim() || (live ? permitName(live) : "")) || "Nova PT"} meta={meta}
        actions={live ? { secondary: [{ label: "Imprimir", icon: PrinterIcon, onClick: () => print() }], menu: [{ label: "Imprimir em branco", icon: PrinterIcon, onClick: () => print(true) }, ...(canEdit && live.state === "rascunho" ? [{ label: "Excluir rascunho", icon: Trash2Icon, destructive: true, disabled: sim.serverDown, onClick: () => setDiscarding(true) }] : [])] } : undefined}
        tabs={<TabsList className="w-full lg:w-fit">{TABS.map(([k, l, Icon]) => <TabsTrigger key={k} value={k}><Icon aria-hidden className="hidden sm:block" />{l}</TabsTrigger>)}</TabsList>} />
      {/* Before the first save only: then the model is fixed and shown once, in Dados da PT. */}
      {canEdit && !live && <ModelSwitch d={d} state={state} />}
      {sim.serverDown && <DownBanner id="wz-down" now={sim.now} note={canEdit ? DOWN_SAVE_NOTE : `Preencher, assinar, devolver e retomar voltam com o servidor.${live && !awaitsResume(live) && STOPPABLE.includes(live.state) ? " Parar continua disponível." : ""}`} />}
        {/* A trilha pertence à aba Etapas e fica em largura inteira, acima das duas colunas. */}
        {tab === "etapas" && rail_}
        <SidePanel label="Estado e dados da PT" panelWidth="22rem" actions={live && ver ? <WizardState permit={live} ver={ver} subline={returnNote ? "Devolvida ao solicitante." : undefined}><TurnCard now={turn.now} then={turn.then} meId={sim.personId} serverDown={sim.serverDown} /></WizardState>
            : d.templateId ? <TurnCard now={turn.now} then={turn.then} meId={sim.personId} serverDown={sim.serverDown} /> : undefined}
          properties={(live || d.templateId) && <WizardFacts d={d} permit={live} ver={ver} rail={rail} canEdit={canEdit} editingScope={open === "escopo"}
            modelFixedWhy={canEdit && live ? (live.state === "devolvida" ? "O modelo é o da PT enviada: não muda na devolução." : "O modelo fica fixo depois que o rascunho é salvo. Para outro modelo, exclua este rascunho e comece outro.") : undefined} />}
          below={<WizardStatus permit={live} plan={plan} firstStage={firstStage} canEdit={canEdit} onScope={open === "escopo"} />}>
          <TabsContent value="etapas" className="flex min-w-0 flex-col gap-4">{returnNote}<AttachmentOpenContext.Provider value={openedFile}>{step}</AttachmentOpenContext.Provider></TabsContent>
          <TabsContent value="completa" className="flex min-w-0 flex-col gap-4">{live?.number ? <AttachmentOpenContext.Provider value={openedFile}>
            <ScopeView permit={live} />
            {ver && stages.filter((st) => railStatus(st.id) !== "futura").map((st) => <StageStep key={st.id} permit={live} ver={ver} stage={st} n={stages.indexOf(st) + 2} status={railStatus(st.id) as Exclude<StageChipStatus, "devolvida">} view={rail.find((r) => r.stage.id === st.id)} editing={false} />)}
          </AttachmentOpenContext.Provider> : <PanelCard><EmptyState icon={FileTextIcon} title="PT ainda não enviada" description="A PT completa, com todas as etapas, aparece aqui depois do envio." /></PanelCard>}</TabsContent>
          {/* Every tab in the same white card as the stages (the table inside loses its own frame). */}
          <TabsContent value="equipe">{live?.number ? <PanelCard className="[&_.app-table]:border-0"><Team permit={live} /></PanelCard> : <PanelCard><EmptyState icon={UserRoundGroupIcon} title="Sem equipe ainda" description="A equipe indicada na PT aparece aqui depois do envio." /></PanelCard>}</TabsContent>
          <TabsContent value="historico">{live ? <PanelCard><History permit={live} /></PanelCard> : <PanelCard><EmptyState icon={ClipboardClockIcon} title="Sem histórico ainda" description="O histórico registra os eventos assim que a PT é criada." /></PanelCard>}</TabsContent>
        </SidePanel>
      </Tabs>
      {/* The bar stays on every tab: Parar must always be in reach. Off Etapas, its step actions bring Etapas back. */}
      <WizardActions permit={live} ver={ver} d={d} plan={plan} open={open} setOpen={(k) => { setTab("etapas"); void go(k) }} steps={steps} myStage={myStage} currentStage={live && isFinalState(live.state) ? null : rail.find((r) => r.status === "atual")?.stage.id ?? null} canEdit={canEdit} submit={submit} discarding={discarding} setDiscarding={setDiscarding} />
    </Page>
  )
}

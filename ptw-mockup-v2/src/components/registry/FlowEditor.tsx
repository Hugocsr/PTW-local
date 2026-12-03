import { Fragment, useEffect, useRef, useState, type ReactNode } from "react"
import { StageStatusArea } from "./StageStatusArea"
import { FreeStage, MandatoryStage } from "./MandatoryStage"
import { RailLine, StageChip, StageLockCorner, StageNumber } from "./StageChip"
import { canInsertStageAt, stagePhase } from "@/core/flowRules"
import { ArrowDownIcon, ArrowUpIcon, ChevronLeftIcon, ChevronRightIcon, LockIcon, PenLineIcon, PlusIcon, SplitIcon, Trash2Icon, UsersIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Segmented } from "@/components/ui/segmented"
import { SearchSelect } from "./SearchSelect"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { InfoTip } from "@/components/shell/InfoTip"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { label, useRegistry } from "@/registry/store"
import { useSim } from "@/sim/SimProvider"
import { uuidv7 } from "@/lib/id"
import { normalizeSeparation, separationKey } from "@/core/templateVersions"
import type { Condition, TemplateContent, Person, RegistryState, SignSlot, Stage } from "@/registry/types"
import { checkRoleAt, checkSlotAt, rolesText, slotKind, type RoleCheck, type RoleReq, type SlotRef } from "@/core/eligibility"
import { checksForSlot as coreChecksForSlot, checksForTemplate as coreChecksForTemplate, signatureProblems as coreSignatureProblems } from "@/core/templateChecks"
import { ConditionEditor, conditionText, InlineName, insertAt as putBack, removedToast, StageSections, type SetTpl } from "./FormEditor"
import { ConfirmDialog, StageGroupHeading, Stepper, ToggleField } from "./common"
import { PickList } from "./PickList"
import { SourceDisclosure } from "./origem"
import { TONE_TEXT } from "@/components/shell/Status"
import { useT } from "@/components/shell/i18n"

/**
 * Fixed by the product in every template: Emissão, Aceite no campo, Entrega, Aceite da área. The
 * supervisor adds free stages anywhere between the Solicitação and the Entrega (SPEC 030, core/flowRules).
 */
export function defaultStages(): Stage[] {
  const slot = (meaning: string): SignSlot => ({ id: uuidv7(), meaning, kind: "cargo", roleIds: [], personId: null, min: 1, required: true })
  return [
    { id: uuidv7(), name: "Solicitação", kind: "solicitacao", slots: [slot("Solicita a PT")] },
    { id: uuidv7(), name: "Emissão", kind: "emissao", locked: true, slots: [slot("Emite a PT")] },
    { id: uuidv7(), name: "Aceite no campo", kind: "aceite_campo", locked: true, slots: [slot("Aceita no campo")] },
    { id: uuidv7(), name: "Entrega", kind: "entrega", locked: true, slots: [slot("Entrega a área")] },
    { id: uuidv7(), name: "Aceite da área", kind: "aceite_area", locked: true, slots: [slot("Encerra a PT")] },
  ]
}

export type { RoleCheck } from "@/core/eligibility"
export { slotKind }

/** Thin wrappers: the rules live in src/core/eligibility.ts and receive today's date explicitly. */
export const checkSlot = (people: Person[], tpl: TemplateContent, sl: SlotRef, pathIds: string[] | null, today: string): RoleCheck[] =>
  checkSlotAt(people, tpl, sl, pathIds, today)
export const checkRole = (people: Person[], roleId: RoleReq, pathIds: string[] | null, today: string, signer = true): RoleCheck[] =>
  checkRoleAt(people, roleId, pathIds, signer, today)

/** The rules live in src/core/templateChecks.ts (pure, shared with the package import). */
export const checksForTemplate = (state: RegistryState, tpl: TemplateContent, roleId: RoleReq, today: string): RoleCheck[] => coreChecksForTemplate(state, tpl, roleId, today)
export const checksForSlot = (state: RegistryState, tpl: TemplateContent, sl: SlotRef, today: string): RoleCheck[] => coreChecksForSlot(state, tpl, sl, today)
export const signatureProblems = (t: TemplateContent, state: RegistryState, today: string): string[] => coreSignatureProblems(t, state, today)

/* ====================================================================== */
/*  Fluxo: per stage, what is filled in and who signs it                   */
/* ====================================================================== */

/** The fixed first stage of the aba Etapas (Escopo): the version's scope, not a stored stage. */
/** `reveal`: bumping `n` opens stage `to` ("dados" for the lead, or a stage id), e.g. the first problem on activating. */
export interface FlowLead { content: ReactNode; reveal?: { n: number; to: string } }
const LEAD = "dados"

export function FlowEditor({ tpl, set, showErrors, lead }: { tpl: TemplateContent; set: SetTpl; showErrors?: boolean; lead?: FlowLead }) {
  const { t } = useT()
  // With the lead, stored stages are numbered from 2, as in the permit (StageRail).
  const off = lead ? 1 : 0
  const { state } = useRegistry()
  const { today } = useSim()

  const roleLabel = (id: string) => label(state.roleTypes, id)
  const roleOptions = state.roleTypes.map((r) => ({ id: r.id, label: r.label }))
  const checksFor = (sl: SlotRef) => checksForSlot(state, tpl, sl, today)
  const people = state.people.filter((p) => p.status !== "inativo")

  const allSlots = tpl.stages.flatMap((s) => s.slots)
  const formItems = (tpl.form?.sections ?? []).flatMap((s) => s.items)
  const slotLabels = new Map<string, string>()
  tpl.stages.forEach((st, i) => st.slots.forEach((sl) => slotLabels.set(sl.id, `${i + 1 + off}. ${sl.meaning || t("fe.noDescription")}`)))
  const protectedSlots = new Set(tpl.separation.filter((r) => r.locked).flatMap((r) => [r.slotA, r.slotB]))
  /** "Pessoa" chosen but nobody picked yet: kept on screen only (the database needs the person with the kind). */
  const [pendingPerson, setPendingPerson] = useState<Set<string>>(new Set())
  // A condição é persistida assim que a pessoa a liga, mesmo sem resposta escolhida (anyOf vazio): aí ela
  // entra nas pendências de "Para ativar, falta" e bloqueia a ativação até a pessoa escolher a resposta.
  const setCondition = (stId: string, sl: SignSlot, c: Condition | undefined) => setSlot(stId, sl.id, { requiredWhen: c })
  // Faixa de etapas: a roda do mouse (deltaY) rola de lado, já que a faixa só rola na horizontal. Listener
  // nativo não-passivo, para poder usar preventDefault (o onWheel do React é passivo). `edges` diz se há
  // mais etapas à esquerda/direita, para acender as setas (desktop) e as bordas que desvanecem o corte.
  const railRef = useRef<HTMLElement>(null)
  const [edges, setEdges] = useState({ left: false, right: false })
  useEffect(() => {
    const el = railRef.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      if (!e.deltaY || el.scrollWidth <= el.clientWidth) return
      e.preventDefault()
      el.scrollLeft += e.deltaY
    }
    const update = () => setEdges({ left: el.scrollLeft > 4, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 })
    update()
    el.addEventListener("wheel", onWheel, { passive: false })
    el.addEventListener("scroll", update, { passive: true })
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => { el.removeEventListener("wheel", onWheel); el.removeEventListener("scroll", update); ro.disconnect() }
  }, [tpl.stages.length])
  // Rola uma "página" do trilho (uma etapa + conector) para o lado, pela seta.
  const scrollRail = (dir: 1 | -1) => railRef.current?.scrollBy({ left: dir * 200, behavior: "smooth" })
  const togglePending = (id: string, on: boolean) => setPendingPerson((cur) => { const n = new Set(cur); if (on) n.add(id); else n.delete(id); return n })

  const newSlot = (): SignSlot => ({ id: uuidv7(), meaning: null, kind: "cargo", roleIds: [], personId: null, min: 1, required: true })
  const setStage = (id: string, patch: Partial<Stage>) => set({ stages: tpl.stages.map((s) => (s.id === id ? { ...s, ...patch } : s)) })
  const setSlot = (stId: string, slId: string, patch: Partial<SignSlot>) =>
    set({ stages: tpl.stages.map((s) => (s.id === stId ? { ...s, slots: s.slots.map((x) => (x.id === slId ? { ...x, ...patch } : x)) } : s)) })
  const move = (i: number, d: -1 | 1) => {
    const j = i + d
    if (j < 0 || j >= tpl.stages.length || tpl.stages[j].locked) return
    const next = [...tpl.stages]
    ;[next[i], next[j]] = [next[j], next[i]]
    set({ stages: next })
  }
  /** A signature is a loose item: removed at once, with "Desfazer" that puts it (and its rules) back in place. */
  const removeSlot = (stId: string, slId: string) => {
    const at = tpl.stages.find((s) => s.id === stId)?.slots.findIndex((x) => x.id === slId) ?? -1
    const slot = tpl.stages.find((s) => s.id === stId)?.slots[at]
    if (!slot) return
    const rules = tpl.separation.map((r, k) => ({ r, k })).filter(({ r }) => r.slotA === slId || r.slotB === slId)
    set({
      stages: tpl.stages.map((s) => (s.id === stId ? { ...s, slots: s.slots.filter((x) => x.id !== slId) } : s)),
      separation: tpl.separation.filter((p) => p.slotA !== slId && p.slotB !== slId),
    })
    removedToast(t("fe.sigRemovedToast"), slot.meaning?.trim() ?? "", () => set((cur) => ({
      stages: cur.stages.map((s) => (s.id === stId ? { ...s, slots: putBack(s.slots, at, slot) } : s)),
      separation: rules.reduce((list, { r, k }) => putBack(list, k, r), cur.separation),
    })))
  }
  /** A removed stage takes its form sections and its separation rules with it. */
  const removeStage = (st: Stage) =>
    set({
      stages: tpl.stages.filter((s) => s.id !== st.id),
      separation: tpl.separation.filter((p) => !st.slots.some((x) => x.id === p.slotA || x.id === p.slotB)),
      form: { ...tpl.form, sections: (tpl.form?.sections ?? []).filter((s) => s.stageId !== st.id) },
    })
  /** One stage open at a time: the rail above picks it. */
  const [openId, setOpenId] = useState<string | undefined>(lead ? LEAD : tpl.stages[0]?.id)
  const leadOpen = !!lead && openId === LEAD
  // Activating with problems opens the stage of the first one: the version page bumps reveal.n (adjusted while rendering).
  const reveal = lead?.reveal
  const [seenReveal, setSeenReveal] = useState(reveal?.n ?? 0)
  if (reveal && reveal.n !== seenReveal) {
    setSeenReveal(reveal.n)
    if (reveal.n) setOpenId(reveal.to)
  }
  /** A etapa que a confirmação de remover está mirando (modal centrado, acima). */
  const [removeTarget, setRemoveTarget] = useState<Stage | null>(null)
  // Cartão de assinatura "em edição": marcado ao clicar/focar e MANTIDO até você ir para outro — não some quando
  // o Combo Box (popover em portal) abre, porque não limpamos no blur (pedido da usuária). Estilo Google Forms.
  const [activeSlot, setActiveSlot] = useState<string | null>(null)
  const open = leadOpen ? undefined : (tpl.stages.find((s) => s.id === openId) ?? tpl.stages[0])
  const insertAt = (k: number) => {
    const next = [...tpl.stages]
    const id = uuidv7()
    next.splice(k, 0, { id, name: "Nova etapa", slots: [newSlot()] })
    set({ stages: next })
    setOpenId(id)
  }

  return (
    <div className="flex max-w-4xl flex-col gap-4">
    {/* Faixa das etapas sem fundo: cada chip guarda uma largura mínima legível (nunca encolhe até o nome
        virar "S..."); quando não cabem, a faixa rola de lado (SPEC 030). O primeiro alinha com o card abaixo. */}
    {/* Rótulo pequeno acima do trilho (quantas etapas) e, à direita, as setas de rolagem agrupadas — fora do
        trilho, para não cobrir os cartões (pedido da usuária). Só no desktop e só quando a faixa transborda. */}
    <div className="flex items-center justify-between gap-2">
      <span className="type-label text-muted-foreground">{t(tpl.stages.length + off === 1 ? "fe.stageCountOne" : "fe.stageCountMany", { n: tpl.stages.length + off })}</span>
      {(edges.left || edges.right) && (
        <div className="hidden items-center gap-1 lg:flex">
          <Button variant="outline" size="icon" aria-label={t("fe.scrollPrev")} disabled={!edges.left} onClick={() => scrollRail(-1)} className="size-8 rounded-full [&_svg]:size-4"><ChevronLeftIcon /></Button>
          <Button variant="outline" size="icon" aria-label={t("fe.scrollNext")} disabled={!edges.right} onClick={() => scrollRail(1)} className="size-8 rounded-full [&_svg]:size-4"><ChevronRightIcon /></Button>
        </div>
      )}
    </div>
    {/* Trilho rola de lado sem barra visível: no desktop, as setas conduzem; no toque (tablet/celular), o
        arrasto. As bordas que desvanecem mostram que há mais etapas além do corte. */}
    <div className="relative">
    <nav ref={railRef} aria-label={t("fe.stepsNav")} className="no-scrollbar overflow-x-auto pt-1 pb-1">
      <ol className="flex min-w-max items-stretch">
        {lead && <StageChip n={1} name={t("fe.requestData")} meta={t("fe.requestDataSummary")} on={leadOpen} onClick={() => setOpenId(LEAD)} corner={<StageLockCorner />} />}
        {tpl.stages.map((st, i) => {
          const items = (tpl.form?.sections ?? []).filter((x) => x.stageId === st.id).reduce((n, x) => n + x.items.length, 0)
          return (
            <Fragment key={st.id}>
              {(i > 0 || !!lead) && (i > 0 && canInsertStageAt(tpl.stages, i)
                // Nó de inserção sobre o trilho: "+" circular discreto entre dois segmentos de linha.
                ? <li className="flex items-center gap-1 px-1">
                    <span aria-hidden className="h-px w-2 bg-border-strong" />
                    <Button variant="ghost" size="icon" className="size-11 rounded-full border border-border-strong bg-background text-muted-foreground hover:border-primary hover:text-primary md:size-8 [&_svg]:size-4 md:[&_svg]:size-3.5" aria-label={t("fe.newStageBefore", { name: st.name })} onClick={() => insertAt(i)}><PlusIcon /></Button>
                    <span aria-hidden className="h-px w-2 bg-border-strong" />
                  </li>
                // Trilho entre etapas que não aceitam inserção: só a linha.
                : <RailLine />)}
              <StageChip n={i + 1 + off} name={st.name} on={st.id === open?.id} onClick={() => setOpenId(st.id)}
                meta={`${t(items === 1 ? "jv.itemOne" : "jv.itemMany", { n: items })} · ${t("fe.sigShort", { n: st.slots.length })}`}
                corner={st.kind ? <StageLockCorner /> : (
                  // Free stages: the trash revealed on hover/focus (SPEC 030).
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button variant="ghost-destructive" size="icon" onClick={() => setRemoveTarget(st)} aria-label={t("fe.removeStage", { name: st.name })}
                        className="pointer-events-none absolute top-1.5 right-1.5 size-7 opacity-0 transition-opacity group-hover/chip:pointer-events-auto group-hover/chip:opacity-100 group-focus-within/chip:pointer-events-auto group-focus-within/chip:opacity-100 focus-visible:pointer-events-auto focus-visible:opacity-100 [&_svg]:size-3.5">
                        <Trash2Icon />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>{t("fe.removeStageAction")}</TooltipContent>
                  </Tooltip>
                )} />
            </Fragment>
          )
        })}
      </ol>
    </nav>
    {/* Bordas que desvanecem o corte (sem bloquear o clique); as setas ficam no topo, fora do trilho. */}
    {edges.left && <div aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-card to-transparent" />}
    {edges.right && <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-card to-transparent" />}
    </div>
    <ol className="mt-5 flex flex-col">
      {lead && leadOpen && (
        <li>
          <section aria-label={t("fe.stageNamed", { n: 1, name: t("fe.requestData") })} className="flex flex-col gap-8">
            <header className="flex flex-col">
              <div className="flex min-h-11 items-start gap-2 md:min-h-9">
                {/* Number and actions sit in a box as tall as one title line (44 / 38 px), so they stay on the first line when the name wraps. */}
                <span className="flex h-11 shrink-0 items-center md:h-9.5"><StageNumber n={1} /></span>
                {/* Fixed name: it is the permit header, not a stored stage. */}
                {/* Same box as an editable name at rest (InlineName: 1 px border, px-1.5, py-1), so the title and the badge
                    below sit at the same x and y on every stage. */}
                <h3 className="type-stage border border-transparent px-1.5 py-1">{t("fe.requestData")}</h3>
              </div>
              <MandatoryStage kind="dados" name={t("fe.requestData")} className="-mt-1 ml-10 border-x border-transparent px-1.5" />
            </header>
            {lead.content}
          </section>
        </li>
      )}
      {tpl.stages.map((st, i) => {
        if (st.id !== open?.id) return null
        const parallel = st.slots.length > 1
        const lockedHere = st.slots.some((s) => protectedSlots.has(s.id))
        return (
          <Fragment key={st.id}>
            <li className="relative">
              <section aria-label={t("fe.stageNamed", { n: i + 1 + off, name: st.name })} className="@container flex flex-col gap-8">
                {/* No box and no divider. Title row: number, name (wraps; at rest at most 2 lines, the rest in a tooltip) and the
                    stage actions; the badge or phase goes on a meta row under the name, so it never squeezes it. */}
                <header className="flex flex-col">
                  <div className="flex min-h-11 flex-wrap items-start gap-2 sm:flex-nowrap md:min-h-9">
                  {/* O número da etapa fica fora do nome editável: orienta (como o "ETAPA n" do chip) sem entrar na edição. */}
                  <span className="flex h-11 shrink-0 items-center md:h-9.5"><StageNumber n={i + 1 + off} /></span>
                  {/* SPEC 027: every stage's name can change (the rules follow `kind`); a mandatory stage keeps its place. */}
                  {/* type-stage! (important): o Input do shadcn impõe text-sm e o utilitário customizado não é deduplicado pelo merge; o ! garante o tamanho da escala. */}
                  <InlineName editLabel={t("fe.editStageName")} wrap className="min-w-0 flex-1" value={st.name} notEmpty maxLength={80} onCommit={(name) => setStage(st.id, { name })} aria-label={t("fe.stageName", { n: i + 1 + off })} inputClassName="type-stage!" />
                  {/* On a phone the actions take their own row (right-aligned), so the name keeps the width. */}
                  {!st.kind && (
                    <div className="flex h-11 shrink-0 items-center max-sm:w-full max-sm:justify-end md:h-9.5">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button variant="ghost" size="icon" className="size-11 md:size-9" aria-label={t("fe.moveUp", { name: st.name })} disabled={i === 0 || !!tpl.stages[i - 1]?.kind} onClick={() => move(i, -1)}><ArrowUpIcon /></Button>
                        </TooltipTrigger>
                        <TooltipContent>{t("fe.moveUpAction")}</TooltipContent>
                      </Tooltip>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button variant="ghost" size="icon" className="size-11 md:size-9" aria-label={t("fe.moveDown", { name: st.name })} disabled={i === tpl.stages.length - 1 || !!tpl.stages[i + 1]?.kind} onClick={() => move(i, 1)}><ArrowDownIcon /></Button>
                        </TooltipTrigger>
                        <TooltipContent>{t("fe.moveDownAction")}</TooltipContent>
                      </Tooltip>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button variant="ghost-destructive" size="icon" className="size-11 shrink-0 md:size-9" aria-label={t("fe.removeStage", { name: st.name })} disabled={lockedHere} onClick={() => setRemoveTarget(st)}><Trash2Icon /></Button>
                        </TooltipTrigger>
                        <TooltipContent>{t("fe.removeStageAction")}</TooltipContent>
                      </Tooltip>
                    </div>
                  )}
                  </div>
                  {/* Under the name's text: number 32 + gap 8, plus the InlineName inset (1 px border + px-1.5); -mt-1 takes back
                      the 36 px edit box's bottom inset, so the meta sits ~4 px under the title (DESIGN: título → meta 4). */}
                  {st.kind && <MandatoryStage kind={st.kind} name={st.name} className="-mt-1 ml-10 border-x border-transparent px-1.5" />}
                  {!st.kind && stagePhase(tpl.stages, i) && <FreeStage phase={stagePhase(tpl.stages, i)!} name={st.name} className="-mt-1 ml-10 border-x border-transparent px-1.5" />}
                </header>
                <SourceDisclosure id={st.id} />

                {/* 1 · what is filled in at this stage (its "+ Seção" sits on the group's heading row, DESIGN.md).
                    Sem border-t: o traço do cabeçalho já é a divisória; evita linha dupla logo abaixo. */}
                <div className="flex flex-col gap-3">
                  <StageSections tpl={tpl} set={set} stageId={st.id} stageName={st.name} />
                </div>

                {/* 2 · who signs it: its own labeled area. Sem border-t: a linha entre Preencher e Assinar era desnecessária; o gap e o título de grupo já separam (pedido da usuária). */}
                <div className="flex flex-col gap-2">
                  <StageGroupHeading icon={PenLineIcon} label={t("fe.signHeading")}>
                    {st.slots.length > 0 && <span className="type-meta tabular-nums">{t(st.slots.length === 1 ? "jv.slotOne" : "jv.slotMany", { n: st.slots.length })}</span>}
                    {parallel && <span className="flex items-center gap-1 type-meta"><SplitIcon className="size-3.5" aria-hidden />{t("fe.parallel")}</span>}
                    <Button variant="ghost" className="ml-auto min-h-11 md:min-h-9" onClick={() => setStage(st.id, { slots: [...st.slots, newSlot()] })}><PlusIcon data-icon="inline-start" />{t("fe.newSignature")}</Button>
                  </StageGroupHeading>
                  <div className="flex min-w-0 flex-col gap-5">
                    {/* Vazio = caixa tracejada centralizada, mesmo padrão do bloco vazio do Escopo (PickList): calma no rascunho, não alarme. A tentativa de ativar é que acende o vermelho. */}
                    {st.slots.length === 0 && <p className="flex items-center justify-center rounded-md border border-dashed px-3 py-6 text-center type-meta">{t("fe.atLeastOneSig")}</p>}
                    {st.slots.map((sl, si) => {
                      const kind = pendingPerson.has(sl.id) ? "pessoa" : slotKind(sl)
                      const named = state.people.find((p) => p.id === sl.personId)
                      const chosen = kind === "pessoa" ? !!named : sl.roleIds.length > 0
                      const checks = chosen ? checksFor(sl) : []
                      const elig = checks.filter((c) => c.ok)
                      const short = chosen && elig.length < sl.min
                      const noRemove = (st.locked && st.slots.length === 1) || protectedSlots.has(sl.id)
                      const rules = tpl.separation.filter((r) => r.slotA === sl.id || r.slotB === sl.id)
                      const paired = new Set(rules.map((r) => (r.slotA === sl.id ? r.slotB : r.slotA)))
                      // Separação pelo mesmo PickList do DS: opções = as outras assinaturas; valor = as já diferenciadas. Ao mudar, adiciona o novo par e tira o removido (respeita o par fixo).
                      const sepValue = rules.map((r) => (r.slotA === sl.id ? r.slotB : r.slotA))
                      const sepOptions = allSlots.filter((o) => o.id !== sl.id).map((o) => ({ id: o.id, label: slotLabels.get(o.id) ?? "" }))
                      const setSeparation = (ids: string[]) => {
                        const keep = new Set(ids)
                        let sep = tpl.separation
                        for (const id of ids) if (!paired.has(id)) sep = [...sep, normalizeSeparation(sl.id, id)]
                        for (const r of rules) {
                          const o = r.slotA === sl.id ? r.slotB : r.slotA
                          if (!keep.has(o) && !r.locked) sep = sep.filter((x) => separationKey(x) !== separationKey(r))
                        }
                        set({ separation: sep })
                      }
                      /* "Assina: A, B ou C · 2 assinaturas · obrigatória só quando …": the slot read in one line. */
                      const who = kind === "pessoa" ? (named?.name ?? t("fe.personToChoose")) : sl.roleIds.length ? rolesText(sl.roleIds, roleLabel) : t("fe.roleToChoose")
                      const cond = sl.requiredWhen
                      const need = !sl.required ? t("fe.optional") : cond ? t("fe.requiredWhen", { cond: conditionText(cond, formItems, state.optionLists) }) : t("fe.required")
                      const summary = [t("fe.signsLabel", { who }), kind === "cargo" && sl.min > 1 ? t("jv.slotMany", { n: sl.min }) : "", need].filter(Boolean).join(" · ")
                      // Assinatura ainda sem cargo/pessoa: entra em "Para ativar, falta" e, ao tentar ativar,
                      // vira alvo da rolagem (data-field-error) e ganha a borda esquerda vermelha.
                      const slotError = !!showErrors && !chosen
                      return (
                        <div key={sl.id} data-field-error={slotError ? "" : undefined} onPointerDownCapture={() => setActiveSlot(sl.id)} onFocusCapture={() => setActiveSlot(sl.id)}
                          className={cn("flex min-w-0 flex-col gap-3 rounded-lg border border-l-4 bg-card p-6 transition-colors", slotError ? "border-l-st-stop-fg" : activeSlot === sl.id ? "border-l-primary" : "border-l-border")}>
                          {/* Rótulo "Assinatura N" como o "Seção N" das seções: dá identidade ao card mesmo sem significado (pedido da usuária). */}
                          <span className="type-label tabular-nums">{t("fe.signature")} {si + 1}</span>
                          <div className="flex items-center gap-1">
                            <InlineName editLabel={t("fe.editSignText")} value={sl.meaning ?? ""} maxLength={120} onCommit={(m) => setSlot(st.id, sl.id, { meaning: m.trim() ? m : null })} placeholder={t("fe.whatSignsHint")} aria-label={t("fe.whatSigns")} aria-invalid={!sl.meaning?.trim()} inputClassName="font-medium" />
                            {/* Selo "Obrigatória" (ou X de remover) na ponta direita, igual ao selo da etapa: cadeado + palavra + ⓘ. */}
                            <span className="ml-auto flex shrink-0 items-center gap-0.5">
                              {noRemove ? (
                                <>
                                  <Badge variant="secondary" className="gap-1"><LockIcon className="size-3" aria-hidden />{t("fe.mandatory")}</Badge>
                                  <InfoTip label={t("fe.sigProtectedAria")}>{t("fe.sigProtected")}</InfoTip>
                                </>
                              ) : (
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button variant="ghost-destructive" size="icon" className="size-11 md:size-9" aria-label={t("fe.removeSig", { name: sl.meaning ?? "" })} onClick={() => removeSlot(st.id, sl.id)}><Trash2Icon /></Button>
                                  </TooltipTrigger>
                                  <TooltipContent>{t("fe.removeSigAction")}</TooltipContent>
                                </Tooltip>
                              )}
                            </span>
                          </div>
                          <SourceDisclosure id={sl.id} className="-mt-2" />

                          <div className="flex flex-col gap-2 @md:flex-row @md:items-start">
                            {/* Segmented do DS (mesma altura do campo ao lado, size sm): escolha única Cargo × Pessoa. */}
                            <Segmented size="sm" value={kind} className="shrink-0" aria-label={t("fe.whoSigns", { name: sl.meaning ?? "" })}
                              options={[{ value: "cargo", label: t("fe.role") }, { value: "pessoa", label: t("fe.person") }]}
                              onValueChange={(v) => {
                                if (v === "pessoa" && sl.kind !== "pessoa") togglePending(sl.id, true)
                                else if (v === "cargo") { togglePending(sl.id, false); if (sl.kind === "pessoa") setSlot(st.id, sl.id, { kind: "cargo", personId: null, delegable: false }) }
                              }} />
                            {kind === "cargo" ? (
                              // Any of the chosen cargos signs ("Gerente industrial, Gerente de manutenção ou Gerente da área").
                              <div className="min-w-0 @md:flex-1">
                                <PickList options={roleOptions} value={sl.roleIds} onChange={(ids) => setSlot(st.id, sl.id, { roleIds: ids })} addLabel={t("fe.role")}
                                  ariaLabel={t("fe.rolesThatSign", { name: sl.meaning ?? "" })} empty={t("fe.pickRole")} />
                              </div>
                            ) : (
                              // Mesmo combobox do DS do "Cargo" (single-select com busca), não um Select simples.
                              <div className="min-w-0 @md:flex-1">
                                <SearchSelect options={people.map((p) => ({ id: p.id, label: p.name, detail: p.company }))}
                                  value={sl.personId ?? undefined}
                                  onChange={(v) => { togglePending(sl.id, false); setSlot(st.id, sl.id, { kind: "pessoa", personId: v ?? null, min: 1 }) }}
                                  placeholder={t("fe.person")} ariaLabel={t("fe.personSigns")} invalid={!named} className="w-full bg-surface-row md:max-w-sm" />
                              </div>
                            )}
                          </div>

                          {/* Resumo em uma linha (só para pessoa nomeada), ABAIXO do campo: assim a troca Cargo/Pessoa não empurra o segmented/campo para cima ou para baixo. */}
                          {kind !== "cargo" && <p className="break-words type-meta">{summary}</p>}

                          {/* Respiro maior aqui: separa o "quem assina" (cargo/pessoa) da linha "quantas / obrigatória" (pedido da usuária). */}
                          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                            {kind === "cargo" && <Stepper label={t("fe.signaturesLabel")} value={sl.min} onChange={(n) => setSlot(st.id, sl.id, { min: n })} />}
                            <ToggleField label={st.locked ? t("fe.requiredFixed") : t("fe.requiredLabel")} checked={sl.required} disabled={st.locked} hint={st.locked ? t("fe.requiredFixedWhy") : undefined} onChange={(v) => setSlot(st.id, sl.id, { required: v, ...(v ? {} : { requiredWhen: undefined }) })} />
                          </div>
                          {!st.kind && kind === "pessoa" && <div className="space-y-3 rounded-lg border p-3">
                            <ToggleField label={t("fe.adminDelegable")} checked={sl.delegable === true} onChange={(v) => setSlot(st.id, sl.id, { delegable: v })} />
                            {sl.delegable && <><p className="type-meta">{t("fe.adminDelegableHelp")}</p><PickList options={roleOptions} value={sl.roleIds} onChange={(ids) => setSlot(st.id, sl.id, { roleIds: ids })} addLabel={t("fe.role")} ariaLabel={t("fe.delegationRoles", { name: sl.meaning ?? "" })} empty={t("fe.pickRoleAdmin")} /></>}
                          </div>}
                          {/* A signature the paper asks only in some cases (e.g. "Vigia, quando houver espaço confinado"). The fixed stages always need theirs. */}
                          {sl.required && !st.locked && (
                            <ConditionEditor idBase={`${sl.id}-rw`} value={sl.requiredWhen} showError={showErrors} lists={state.optionLists}
                              sources={tpl.stages.slice(0, i + 1).flatMap((x) => (tpl.form?.sections ?? []).filter((s) => s.stageId === x.id || (s.stageId === undefined && x === tpl.stages[0]))).flatMap((s) => s.items).filter((x) => x.kind === "marcacao" || x.kind === "verificacao")}
                              legend={t("fe.requiredWhenLegend")} toggle={t("fe.requiredWhenToggle")}
                              onChange={(c) => setCondition(st.id, sl, c)} />
                          )}

                          {chosen && (
                            <span className={cn("flex items-start gap-1.5 type-meta", short ? cn("font-medium", TONE_TEXT.stop) : TONE_TEXT.ok)}>
                              <UsersIcon className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                              <span>{kind === "pessoa"
                                ? (elig.length ? t("fe.canSign", { name: named?.name ?? "" }) : t("fe.cannotSign", { name: named?.name ?? "", reason: checks[0]?.reasons[0] ?? "" }))
                                : elig.length === 0 ? t("fe.noneEligible", { roles: rolesText(sl.roleIds, roleLabel) }) : t("fe.eligible", { list: elig.map((c) => c.person.name).join(", ") })}</span>
                            </span>
                          )}

                          {/* Separação: o mesmo PickList (combobox do DS) do "Cargo", com a regra como rótulo. Respiro maior acima (pedido da usuária). */}
                          {sepOptions.length > 0 && (
                            <div className="mt-3 flex flex-col gap-2">
                              {/* Título em largura cheia (fora do PickList, que é max-w-sm), para não quebrar em 2 linhas. */}
                              <p className="type-field text-foreground">{t("fe.differentHeader")}</p>
                              <PickList options={sepOptions} value={sepValue} onChange={setSeparation}
                                addLabel={t("fe.differentAdd")} empty={t("fe.differentEmpty")}
                                ariaLabel={t("fe.differentHeader")} />
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>

                {/* 3 · SPEC 025: the Status da PT of this stage (labels of the client's process, read by no rule) */}
                <StageStatusArea stage={st} onChange={(next) => setStage(st.id, { statuses: next.statuses })} />
              </section>
            </li>
          </Fragment>
        )
      })}
    </ol>
    <ConfirmDialog
      open={!!removeTarget}
      onOpenChange={(o) => { if (!o) setRemoveTarget(null) }}
      label={t("fe.removeStageAction")}
      what={removeTarget?.name || t("fe.stageNoun")}
      detail={removeTarget && (tpl.form?.sections ?? []).some((s) => s.stageId === removeTarget.id) ? t("fe.removeStageDetailForm") : t("fe.removeStageDetail")}
      onConfirm={() => { if (removeTarget) removeStage(removeTarget) }}
    />
    </div>
  )
}

import { useState } from "react"
import { toast } from "sonner"
import { CalendarClockIcon, LockIcon, OctagonXIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { ActionBar } from "@/components/shell/ActionBar"
import { TONE_TEXT } from "@/components/shell/Status"
import { cn } from "@/lib/utils"
import { actionLabel, canReturn, type SignPlan } from "@/core/signing"
import { awaitsResume, canStop, planResume, STOPPABLE } from "@/core/stopResume"
import { planExtend } from "@/core/extension"
import { useData } from "@/data/context"
import type { Permit } from "@/permit/types"
import { label, useRegistry } from "@/registry/store"
import type { TemplateVersion } from "@/registry/types"
import { useSim } from "@/sim/SimProvider"
import { AssinarDialog } from "../AssinarDialog"
import { ExtendDialog } from "../ExtendDialog"
import { ResumeDialog } from "../ResumeDialog"
import { StopSheet } from "../StopSheet"
import { goBack, navigate } from "../nav"
import type { ScopeDraft } from "../useScopeDraft"
import type { ScopeField } from "@/core/draftScope"
import { HolderText } from "../HolderText"

export interface WizardStep { key: string; name: string; disabled?: boolean }

interface Note { id: string; text: string; tone?: "stop"; holder?: { id: string; number: string } }
/** The bar's note: one short line per waiting action, each id the button's aria-describedby. A PT that holds
 *  the equipment is a permission block: a lock and the link to that PT (rule "um equipamento, uma PT aberta"). */
function Notes({ notes }: { notes: Note[] }) {
  if (!notes.length) return null
  return <span className="flex flex-col gap-0.5">{notes.map((n) => <span key={n.id} id={n.id} className={cn(n.holder && "inline-flex items-start gap-1 sm:justify-end", n.tone && TONE_TEXT[n.tone])}>
    {n.holder && <LockIcon className="mt-0.5 size-3.5 shrink-0" aria-hidden />}<span><HolderText text={n.text} holders={n.holder ? [n.holder] : []} /></span>
  </span>)}</span>
}

const DISCARD_REASON = "Rascunho excluído pelo solicitante"

/** Where each scope field lives on the page (ScopeStep ids): focus it and bring it to the middle of the screen. */
const FIELD_ID: Record<ScopeField, string> = { modelo: "wz-model", servico: "wz-scope", local: "wz-location", ativos: "wz-assets", janela: "wz-start", equipe: "wz-equipe" }
function focusField(field: ScopeField) {
  const el = document.getElementById(FIELD_ID[field]) ?? document.getElementById("wz-escopo")
  el?.scrollIntoView({ block: "center", behavior: "smooth" })
  if (el && !el.matches("button, input, textarea, select, [tabindex]")) el.setAttribute("tabindex", "-1")
  el?.focus({ preventScroll: true })
}

/**
 * The page's one place to act (ActionBar): on Escopo, "Continuar para <próxima>" once the scope is
 * complete; on the stage that is this person's turn, "Revisar e enviar" / "Assinar: …" (the review is the
 * sign dialog) and Devolver; anywhere else, back to the previous stage and a jump to the one that is theirs.
 * Retomar, Prorrogar and Parar join when the PT is in the field (Parar last, red, always reachable).
 */
export function WizardActions({ permit, ver, d, plan, open, setOpen, steps, myStage, currentStage, canEdit, submit, discarding, setDiscarding }: {
  permit: Permit | undefined; ver: TemplateVersion | undefined; d: ScopeDraft; plan: SignPlan | null; open: string; setOpen: (k: string) => void
  steps: WizardStep[]; myStage: string | null; currentStage: string | null; canEdit: boolean; submit: boolean
  /** "Excluir rascunho" lives in the page header menu (SPEC 014); the confirmation is here. */
  discarding: boolean; setDiscarding: (o: boolean) => void
}) {
  const { state } = useRegistry()
  const port = useData()
  const sim = useSim()
  const me = state.people.find((p) => p.id === sim.personId)
  const [sign, setSign] = useState<{ returning: boolean } | null>(null)
  const [stopping, setStopping] = useState(false)
  const [resuming, setResuming] = useState(false)
  const [extending, setExtending] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [busy, setBusy] = useState("")
  const at = steps.findIndex((s) => s.key === open)
  const nextStep = steps[at + 1]

  // In the field: Retomar, Prorrogar, Parar (the same rules as the PT page).
  const waiting = !!permit && awaitsResume(permit)
  const resume = permit && ver && waiting && me ? planResume({ permit, ver, signer: me, people: state.people, locations: state.locations, roleLabel: (id) => label(state.roleTypes, id), now: sim.now, today: sim.today, serverDown: sim.serverDown }) : null
  const ext = permit && ver && me ? planExtend({ permit, ver, signer: me, people: state.people, locations: state.locations, roleLabel: (id) => label(state.roleTypes, id), now: sim.now, today: sim.today, timezone: state.units[0]?.timezone, serverDown: sim.serverDown }) : null
  const showExtend = !!ext && ext.checks.every((c) => c.ok || c.id === "server")
  const stop = permit && me ? canStop(permit, me, sim.now) : null
  const showStop = !!permit && !!stop && !waiting && STOPPABLE.includes(permit.state)
  const resumeFail = resume?.checks.find((c) => !c.ok)
  const extFail = showExtend ? ext!.checks.find((c) => !c.ok) : undefined
  const field = <>
    {waiting && resume && <Button variant={resumeFail ? "outline" : "default"} disabled={!!resumeFail} aria-describedby={resumeFail ? (resumeFail.id === "server" ? "wz-down" : "wz-why-resume") : undefined} onClick={() => setResuming(true)}>Retomar</Button>}
    {showExtend && <Button variant="outline" disabled={!!extFail} aria-describedby={extFail ? "wz-why-extend" : undefined} onClick={() => setExtending(true)}><CalendarClockIcon data-icon="inline-start" />Prorrogar</Button>}
  </>
  // Parar: its own full-width row on a phone (56 px, "Parar o trabalho"), last in the row from md (DESIGN.md · Parar).
  const stopButton = showStop ? <Button variant="stop" disabled={!stop!.ok} aria-describedby={!stop!.ok ? "wz-why-stop" : undefined} onClick={() => setStopping(true)}>
    <OctagonXIcon data-icon="inline-start" /><span className="md:hidden">Parar o trabalho</span><span className="max-md:hidden">Parar</span></Button> : undefined
  // One line per action that waits, each with its reason (a disabled button never stands without one).
  const fieldNotes: Note[] = [
    ...(waiting && resumeFail && resumeFail.id !== "server" ? [{ id: "wz-why-resume", text: `Retomar bloqueado: ${resumeFail.text}` }] : []),
    ...(extFail ? [{ id: "wz-why-extend", text: `Prorrogar: ${extFail.text}` }] : []),
    ...(showStop && stop && !stop.ok ? [{ id: "wz-why-stop", text: `Parar: ${stop.reason}` }] : []),
  ]

  // Leaving a new PT saves what is pending; if it cannot (or nothing was ever saved), the person decides.
  const leave = async () => {
    if (!d.autosave.unsaved) return goBack("solicitacoes")
    if (d.autosave.state.kind === "incomplete" || !(await d.autosave.flush())) return setLeaving(true)
    goBack("solicitacoes")
  }
  const discard = async () => {
    if (!permit || busy) return
    // A data source without discard must not pretend it worked.
    if (!port.permits.discard) { toast.error("Não foi possível excluir o rascunho", { description: "Esta origem de dados não exclui rascunhos." }); return }
    setBusy("discard")
    const e = await port.permits.discard(permit.id, DISCARD_REASON)
    setBusy("")
    if (e) { toast.error("Não foi possível excluir o rascunho", { description: e.message }); return }
    setDiscarding(false); toast.success("Rascunho excluído"); navigate("solicitacoes")
  }

  let bar
  if (open === "escopo" && canEdit) {
    // Always enabled (a disabled button hides the way): the click either moves on or takes the person to what stops it.
    const first = d.problems[0]
    const goNext = async () => {
      if (sim.serverDown) return toast.error("Sem servidor", { description: "O Escopo volta a ser salvo com o servidor." })
      if (!nextStep || first) {
        const field = !nextStep ? "modelo" : first.field
        focusField(field)
        const more = d.problems.length > 1 ? ` (e mais ${d.problems.length - 1})` : ""
        return toast.error("Complete o Escopo para continuar", { description: `${first?.text ?? "Escolha o modelo."}${more}` })
      }
      if (await d.autosave.flush()) setOpen(nextStep.key)
      else toast.error("Não foi possível salvar o Escopo", { description: "Confira a conexão e tente de novo; o que você preencheu continua aqui." })
    }
    bar = <ActionBar start={<Button variant="ghost" onClick={() => void leave()}>{permit ? "Sair" : "Cancelar"}</Button>}
      >
      {/* No standing "what is missing" note: Continuar says it (toast + focus on the field) when tried. */}
      <Button variant={nextStep ? "default" : "outline"} aria-describedby={sim.serverDown ? "wz-down" : undefined} onClick={() => void goNext()}>{nextStep ? `Continuar para ${nextStep.name}` : "Continuar"}</Button>
    </ActionBar>
  } else if (permit && plan && open === myStage) {
    const pending = plan.checks.filter((c) => c.fill && !c.ok)
    const fail = !plan.fillOnly ? plan.checks.find((c) => !c.ok && !c.fill) : undefined
    const giveBack = !!me && pending.length > 0 && !fail && canReturn(permit, plan, me.id)
    const label = submit ? (permit.state === "devolvida" ? "Revisar e reenviar" : "Revisar e enviar") : actionLabel(permit, plan)
    const blocked = pending.find((c) => c.blocked)
    const why = sim.serverDown ? "" : fail ? `${fail.holder ? "" : "Bloqueado: "}${fail.text}` : blocked ? `Bloqueada: ${blocked.text}` : pending.length ? (pending.length === 1 ? pending[0].text : `${pending[0].text} (e mais ${pending.length - 1} ${pending.length === 2 ? "seção" : "seções"})`) : ""
    // Pending answers do not disable the act: the click takes the person to the first section still open.
    const act = async () => {
      // The send reads the saved PT: the Escopo on screen is saved first, or the dialog would show the old one.
      if (submit && !(await d.autosave.flush())) return toast.error("Não foi possível salvar o Escopo", { description: "Confira o Escopo e tente de novo." })
      if (pending.length) {
        const first = blocked ?? pending[0]
        // From Equipe or PT completa: Etapas comes back first, then the section is looked up.
        setOpen(open)
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
        // The electrical shift check is answered in the side panel (ElectricalPanel), not in a section.
        const el = first.id === "turno" ? document.querySelector<HTMLElement>("[data-electrical]") : document.getElementById(`fs-${first.id.replace(/^form_/, "")}`)
        el?.scrollIntoView({ block: "start", behavior: "smooth" })
        el?.closest("section")?.querySelector<HTMLElement>("input:not([disabled]), textarea:not([disabled]), button:not([disabled])")?.focus({ preventScroll: true })
        return toast.error("Complete a etapa para continuar", { description: why })
      }
      setSign({ returning: false })
    }
    // A permission block (holder) is neutral with a lock; a rule block is red (DESIGN.md · motivo do bloqueio).
    const notes: Note[] = [...(why ? [{ id: "wz-why", text: why, holder: fail?.holder, tone: (fail && !fail.holder) || blocked ? "stop" as const : undefined }] : []), ...fieldNotes]
    bar = <ActionBar safety note={<Notes notes={notes} />} stop={stopButton} start={submit ? <Button variant="ghost" onClick={() => void leave()}>Sair</Button> : undefined}>
      {giveBack && <Button variant="outline" onClick={() => setSign({ returning: true })}>Devolver</Button>}
      <Button variant={fail?.holder ? "outline" : "default"} disabled={sim.serverDown || !!fail} aria-describedby={sim.serverDown ? "wz-down" : why ? "wz-why" : undefined} onClick={() => void act()}>{label}</Button>
      {field}
    </ActionBar>
  } else {
    // Only reading here: no wizard paging (the rail navigates); the way to the person's own stage, or back to where the PT is.
    const mine = myStage ? steps.find((s) => s.key === myStage) : undefined
    const now = currentStage && currentStage !== open ? steps.find((s) => s.key === currentStage) : undefined
    const hasAny = !!mine || !!now || showStop || showExtend || (waiting && !!resume) || fieldNotes.length > 0
    bar = hasAny ? <ActionBar safety={waiting} note={<Notes notes={fieldNotes} />} stop={stopButton}>
      {mine && mine.key !== open && <Button variant="outline" onClick={() => setOpen(mine.key)}>Ir para sua etapa: {mine.name}</Button>}
      {!mine && now && <Button variant="outline" onClick={() => setOpen(now.key)}>Ir para a etapa atual</Button>}
      {field}
    </ActionBar> : null
  }

  return <>
    {bar}
    {permit && <>
      <AssinarDialog permitId={sign ? permit.id : null} returning={sign?.returning} onClose={() => setSign(null)} onEditScope={canEdit ? () => setOpen("escopo") : undefined} />
      <StopSheet permitId={stopping ? permit.id : null} onClose={() => setStopping(false)} />
      <ResumeDialog permitId={resuming ? permit.id : null} onClose={() => setResuming(false)} />
      <ExtendDialog permitId={extending ? permit.id : null} onClose={() => setExtending(false)} />
    </>}
    <Dialog open={leaving} onOpenChange={setLeaving}><DialogContent><DialogHeader className="pr-10"><DialogTitle>Sair sem salvar?</DialogTitle>
      <DialogDescription>{d.autosave.state.kind === "incomplete" && !permit ? `O rascunho ainda não foi salvo: escolha ${d.autosave.missing || "os dados do serviço"} para ele começar a ser salvo. O que você preencheu será perdido.` : "Não foi possível salvar as últimas alterações. Elas serão perdidas."}</DialogDescription></DialogHeader>
      <DialogFooter><Button variant="outline" className="min-h-11 md:min-h-9" onClick={() => setLeaving(false)}>Continuar preenchendo</Button><Button variant="destructive" className="min-h-11 md:min-h-9" onClick={() => { setLeaving(false); goBack("solicitacoes") }}>Sair sem salvar</Button></DialogFooter>
    </DialogContent></Dialog>
    <Dialog open={discarding} onOpenChange={(o) => { if (!busy) setDiscarding(o) }}><DialogContent><DialogHeader className="pr-10"><DialogTitle>Excluir rascunho</DialogTitle>
      <DialogDescription>O rascunho sai da sua lista e de todas as outras. O registro e o histórico continuam na auditoria.</DialogDescription></DialogHeader>
      <DialogFooter><Button variant="outline" className="min-h-11 md:min-h-9" onClick={() => setDiscarding(false)} disabled={!!busy}>Voltar</Button><Button variant="destructive" className="min-h-11 md:min-h-9" disabled={!!busy || sim.serverDown} onClick={() => void discard()}>{busy ? "Excluindo…" : "Excluir rascunho"}</Button></DialogFooter>
    </DialogContent></Dialog>
  </>
}

import { useMemo, useState } from "react"
import { CheckIcon, CircleAlertIcon, LockIcon } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { pathIds, railOf } from "@/core/permitView"
import { actionLabel, actionVerb, canReturn as mayReturn, planSign } from "@/core/signing"
import { useData, useMySignature, usePermitActs, usePlaceProblem } from "@/data/hooks"
import { choiceProblem, initialChoice, resolveChoice, SignatureChooser, type MarkChoice } from "../signature/SignatureChooser"
import { equipmentOf } from "./useMyWork"
import { usePermits } from "@/permit/store"
import { label, useRegistry } from "@/registry/store"
import { useSim } from "@/sim/SimProvider"
import { FormAnswersView } from "../registry/FormFill"
import { permitName } from "@/core/permitFormat"
import { navigate } from "./nav"
import { HolderText } from "./HolderText"
import { TONE_TEXT } from "../shell/Status"
import { cn } from "@/lib/utils"
import { hms } from "@/core/time"
import { useActFeedback } from "./useActFeedback"
import { ActFeedback } from "./ActFeedback"
import { PermitActDialog } from "./PermitActDialog"
import { ScopeSummary } from "./ScopeSummary"

/**
 * Review and sign. Filling in happens on the PT's Etapas tab; this surface shows what the person
 * signs, the checks, the signature mark (SPEC 038: use the saved one, draw now or write the name) and the
 * act itself (one button, no hold): Enviar, Reenviar, Assinar or Entregar. A bottom sheet on a phone (thumb reach, clear of the keyboard), a centered dialog elsewhere.
 * `onEditScope`: for the requester, "Alterar" next to the scope closes the review and opens etapa 1 · Escopo.
 */
export function AssinarDialog({ permitId, returning = false, onClose, onEditScope }: { permitId: string | null; returning?: boolean; onClose: () => void; onEditScope?: () => void }) {
  return permitId ? <Form key={`${permitId}${returning}`} permitId={permitId} startReturning={returning} onClose={onClose} onEditScope={onEditScope} /> : null
}

function Form({ permitId, startReturning, onClose, onEditScope }: { permitId: string; startReturning: boolean; onClose: () => void; onEditScope?: () => void }) {
  const { state } = useRegistry()
  const store = usePermits()
  const sim = useSim()
  const [returning, setReturning] = useState(startReturning)
  const [reason, setReason] = useState("")
  const acts = usePermitActs()
  const feedback = useActFeedback()
  const { session } = useData()
  const mine = useMySignature()
  // Até a pessoa mexer, a escolha segue a rubrica cadastrada (que chega depois da primeira pintura).
  const [picked, setPicked] = useState<MarkChoice | null>(null)
  const choice = picked ?? initialChoice(mine.saved)

  const permit = store.permits.find((p) => p.id === permitId)
  const ver = state.templates.find((t) => t.id === permit?.templateId)?.versions.find((v) => v.id === permit?.versionId)
  const me = state.people.find((p) => p.id === sim.personId)
  const placeProblem = usePlaceProblem(permit, ver)
  const plan = useMemo(() => {
    if (!permit || !ver || !me) return null
    const rail = railOf(permit, ver, store.signatures, state.people, state.locations, sim.today, sim.now, state.delegations)
    return planSign({ permit, ver, rail, placeProblem, permits: store.permits, signer: me, roleLabel: (id) => label(state.roleTypes, id), now: sim.now, today: sim.today, timezone: state.units[0]?.timezone, serverDown: sim.serverDown, equipment: equipmentOf(state), people: state.people, form: store.formOf(permit, ver), pathIds: pathIds(state.locations, permit.locationId), lists: state.optionLists })
  }, [permit, ver, me, store, state, sim.now, sim.today, sim.serverDown, placeProblem])

  if (!permit || !ver || !me || !plan) return <PermitActDialog busy={feedback.busy} onClose={onClose}><DialogHeader><DialogTitle>PT não encontrada</DialogTitle></DialogHeader></PermitActDialog>

  const verb = actionVerb(permit, plan)
  const slot = plan.slot
  const form = store.formOf(permit, ver)
  const stageSections = form.sections.filter((s) => s.stageId === plan.stageId)
  const failures = plan.checks.filter((c) => !c.ok)
  // Equipment held by another open PT: no "Preencher e enviar" shortcut, the act itself is impossible.
  const fillOpen = failures.some((c) => c.fill) && !failures.some((c) => c.holder)
  const canSign = failures.length === 0
  const canReturn = mayReturn(permit, plan, me.id)
  const canGiveBack = canReturn && !!reason.trim() && !sim.serverDown

  // Inside the PT it is a tab change (no history entry); from elsewhere it opens the PT.
  const toEtapas = () => { onClose(); navigate(`pt/${permitId}/etapas`, { replace: window.location.hash.startsWith(`#pt/${permitId}/`) }) }
  const markWhy = choiceProblem(choice, mine.saved, mine.loading)
  const sign = async () => {
    if (!slot || !canSign || markWhy || feedback.busy) return
    // SPEC 038: a rubrica escolhida vai com o ato; guardar como a cadastrada vem depois do ato feito.
    let mark: Awaited<ReturnType<typeof resolveChoice>>
    try { mark = await resolveChoice(choice, me.name) } catch { toast.error("Não foi possível gerar a imagem da rubrica"); return }
    // The store checks everything again (the database's rules) and refuses with the code when it must.
    if (!await feedback.run(() => acts.sign({ permitId, slotId: slot.slot.id, personId: me.id, mark: { kind: mark.kind }, ...(mark.png ? { markPng: mark.png } : {}) }))) return
    if (mark.keep && mark.png) {
      const e = await session.saveMySignature(mark.png)
      if (e) toast.warning("Assinado, mas a rubrica não foi guardada", { description: e.message })
    }
    const done = { Enviar: "PT enviada", Reenviar: "PT reenviada: nova revisão, assinaturas anteriores anuladas", Entregar: "Área entregue", Assinar: "Assinado" }[verb]
    toast.success(done, { description: `${permit.number ? `${permit.number} · ` : ""}${hms(sim.now)}` })
    onClose()
  }
  const giveBack = async () => {
    if (!canGiveBack || feedback.busy) return
    if (!await feedback.run(() => acts.refuse({ permitId, personId: me.id, reason: reason.trim() }))) return
    toast.warning("PT devolvida", { description: reason.trim() })
    onClose()
  }

  return (
    <PermitActDialog busy={feedback.busy} onClose={onClose}
      desktopClassName="flex h-[min(46rem,90svh)] flex-col sm:max-w-2xl"
      sheetClassName="data-[side=bottom]:h-[90dvh]"
      sheetInnerClassName="mx-auto flex min-h-full w-full max-w-md flex-col gap-4 p-4">
      <DialogHeader className="pr-10">
        <DialogTitle>{returning ? "Devolver" : verb} · {permit.number ? permitName(permit) : permit.scope || permitName(permit)}{permit.number ? ` r${permit.revision}` : ""}</DialogTitle>
        <DialogDescription className="sr-only">{returning ? "Diga o que precisa mudar e devolva." : "Revise o que vai assinar e assine."}</DialogDescription>
      </DialogHeader>

      {/* What is reviewed scrolls; the act stays in view at the bottom. */}
      <div className="-mx-1 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-1">
      {slot && (
        <div className="flex flex-col gap-0.5">
          <span className="type-title">{slot.slot.meaning}</span>
          <span className="type-meta">Etapa {plan.stageName}</span>
          {slot.eligible.find((e) => e.person.id === me.id && e.ok)?.delegation && <p className="type-body">Você assina em nome de {state.people.find((p) => p.id === slot.slot.personId)?.name}, por delegação administrativa. Sua identidade será preservada no registro.</p>}
        </div>
      )}

      {!returning && (
        // What is authorised: which equipment, where, when, who (GOV.UK "check answers"; the requester can change it).
        <section className="flex flex-col gap-2" aria-labelledby="sign-scope">
          <span className="flex items-baseline justify-between gap-2">
            <span id="sign-scope" className="type-label">Escopo</span>
            {onEditScope && <Button variant="link" size="sm" className="h-auto min-h-11 p-0 md:min-h-0" onClick={() => { onClose(); onEditScope() }}>Alterar<span className="sr-only"> o Escopo</span></Button>}
          </span>
          <ScopeSummary permit={permit} brief className="rounded-lg border bg-surface-well p-3" />
        </section>
      )}

      {stageSections.length > 0 && !fillOpen && !returning && (
        <div className="flex flex-col gap-2">
          <span className="flex items-center gap-1.5 type-meta">
            {plan.sealed && <LockIcon className="size-3.5" aria-hidden />}
            {plan.sealed ? "Selado na primeira assinatura desta etapa. Você assina o mesmo conteúdo." : "O que você assina:"}
          </span>
          <FormAnswersView form={{ sections: stageSections }} stages={ver.stages} answers={permit.answers} showStage={false} />
        </div>
      )}

      {returning ? null : failures.length === 0 ? (
        <p className={cn("flex items-center gap-2 type-body font-medium", TONE_TEXT.ok)}><CheckIcon className="size-4 shrink-0" aria-hidden />Verificações em ordem</p>
      ) : (
        <ul className="flex flex-col gap-1.5" aria-label="Verificações que falharam">
          {failures.map((c) => (
            <li key={c.id} className={cn("flex items-start gap-2 type-body", TONE_TEXT.stop)}>
              {c.holder ? <LockIcon className="mt-0.5 size-4 shrink-0" aria-hidden /> : <CircleAlertIcon className="mt-0.5 size-4 shrink-0" aria-hidden />}
              <span><span className="sr-only">Falha: </span><HolderText text={c.text} holders={c.holder ? [c.holder] : []} /></span>
            </li>
          ))}
        </ul>
      )}

      {!returning && !fillOpen && slot && (
        <section aria-labelledby="mark-h" className="flex flex-col gap-2 border-t pt-3">
          <h3 id="mark-h" className="type-section">Sua assinatura</h3>
          <SignatureChooser personName={me.name} saved={mine.saved} loading={mine.loading} value={choice} disabled={feedback.busy}
            onChange={setPicked} />
        </section>
      )}

      {returning && (
        // Devolver is a decision on record, like Assinar: the reason, then the button.
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="return-reason">Motivo da devolução</Label>
          <Input id="return-reason" autoFocus disabled={feedback.busy} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="O que precisa mudar" aria-describedby={sim.serverDown ? "return-help" : undefined} className="min-h-11 md:min-h-9" />
          {sim.serverDown && <span id="return-help" className={cn("type-meta", TONE_TEXT.stop)}>Sem servidor: não dá para devolver.</span>}
        </div>
      )}

      {/* Footer (DESIGN.md): the buttons on the right, primary last; on a phone stacked, primary on top,
          full width. Cancelar (or Voltar, back to signing) left of the primary; Devolver, a secondary, leftmost. */}
      </div>
      {/* SPEC 038: com a rubrica o conteúdo cresce; o conteúdo rola e os botões ficam fora da rolagem, sempre à vista. */}
      <div className="mt-auto flex shrink-0 flex-col gap-3 border-t pt-3">
        <ActFeedback {...feedback} />
        <DialogFooter className="flex-col-reverse gap-2 sm:flex-col-reverse md:flex-row md:items-center md:justify-end">
          {returning ? (
            <>
              <Button variant="outline" className="min-h-11 w-full md:min-h-9 md:w-auto" disabled={feedback.busy} onClick={() => (startReturning ? onClose() : setReturning(false))}>{startReturning ? "Cancelar" : "Voltar"}</Button>
              <Button variant="stop" className="min-h-11 w-full md:min-h-9 md:w-auto" disabled={!canGiveBack || feedback.busy} aria-describedby={sim.serverDown ? "return-help" : undefined} onClick={() => void giveBack()}>{feedback.busy ? "Devolvendo…" : "Devolver a PT"}</Button>
            </>
          ) : (
            <>
              {canReturn && <Button variant="outline" className="min-h-11 w-full md:min-h-9 md:w-auto md:mr-auto" disabled={feedback.busy} onClick={() => setReturning(true)}>Devolver</Button>}
              <Button variant="outline" className="min-h-11 w-full md:min-h-9 md:w-auto" disabled={feedback.busy} onClick={onClose}>Cancelar</Button>
              {fillOpen
                ? <Button className="min-h-11 w-full md:min-h-9 md:w-auto" disabled={feedback.busy} onClick={toEtapas}>{actionLabel(permit, plan, true)}</Button>
                : <Button className="min-h-11 w-full md:min-h-9 md:w-auto md:min-w-36" disabled={!canSign || !!markWhy || feedback.busy} title={markWhy ?? undefined} onClick={() => void sign()}>
                    {choice.option === "usar" && mine.saved && !feedback.busy && <img src={mine.saved.url} alt="" aria-hidden className="h-5 max-w-16 rounded-sm bg-white object-contain px-0.5" />}
                    {feedback.busy ? "Registrando…" : verb}
                  </Button>}
            </>
          )}
        </DialogFooter>
      </div>
    </PermitActDialog>
  )
}

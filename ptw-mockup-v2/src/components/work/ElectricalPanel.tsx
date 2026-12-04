import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { electricalShift, revalidationDenied, type RevalidationInput } from "@/core/electrical"
import { dmHms, instant, wallOf } from "@/core/time"
import { windowLimitDenied } from "@/core/windowLimit"
import { usePermitActs } from "@/data/hooks"
import { usePermits } from "@/permit/store"
import { useRegistry } from "@/registry/store"
import { useSim } from "@/sim/SimProvider"
import type { Permit } from "@/permit/types"
import type { FormSpec, TemplateVersion } from "@/registry/types"
import { PermitActDialog } from "./PermitActDialog"
import { useActFeedback } from "./useActFeedback"
import { ActFeedback } from "./ActFeedback"
import { useT } from "../shell/i18n"

export function ElectricalPanel({ permit, ver, form }: { permit: Permit; ver: TemplateVersion; form: FormSpec }) {
  const [open, setOpen] = useState(false)
  const { signatures } = usePermits()
  const sim = useSim()
  const { state } = useRegistry()
  const { t } = useT()
  if (!form.electrical) return null
  const newer = form.electrical.standard === "preparacao2027"
  const tz = state.units[0]?.timezone
  const shift = permit.revalidation ? { start: permit.revalidation.shiftStart, end: permit.revalidation.shiftEnd } : electricalShift(form, permit.answers, tz)
  const issuerSlots = ver.stages.filter((s) => s.kind === "emissao").flatMap((s) => s.slots.map((sl) => sl.id))
  const issuer = signatures.some((s) => s.permitId === permit.id && s.rev === permit.revision && !s.voidedAt && s.personId === sim.personId && issuerSlots.includes(s.slotId))
  const can = newer && issuer && ["emitida", "ativa", "suspensa", "expirada"].includes(permit.state)
  return <section data-electrical tabIndex={-1} className="flex min-w-0 flex-col gap-2 border-t pt-3" aria-label={t("electrical.controlsAria")}>
    <h3 className="type-section">{newer ? t("electrical.title2027") : t("electrical.titleCurrent")}</h3>
    <p className="type-meta text-muted-foreground">{newer ? t("electrical.ref2027") : t("electrical.refCurrent")}</p>
    {shift && <p className="type-meta">{t("electrical.shift", { start: dmHms(shift.start, tz), end: dmHms(shift.end, tz) })}</p>}
    {permit.revalidation && <p className="type-meta">{t("electrical.revalidatedBy", { at: dmHms(permit.revalidation.at, tz), name: state.people.find((p) => p.id === permit.revalidation?.personId)?.name ?? t("electrical.responsible") })} {permit.revalidation.reason}</p>}
    {can && <Button variant="outline" className="min-h-11 w-full md:min-h-9" disabled={sim.serverDown || !!permit.holdReason} onClick={() => setOpen(true)}>{t("electrical.revalidateShift")}</Button>}
    {can && permit.holdReason && <p className="type-meta">{t("electrical.blockedByStop")}</p>}
    {open && <RevalidateForm permit={permit} ver={ver} form={form} onClose={() => setOpen(false)} />}
  </section>
}

function RevalidateForm({ permit, ver, form, onClose }: { permit: Permit; ver: TemplateVersion; form: FormSpec; onClose: () => void }) {
  const sim = useSim()
  const { state } = useRegistry()
  const { signatures } = usePermits()
  const acts = usePermitActs()
  const feedback = useActFeedback()
  const { t } = useT()
  const tz = state.units[0]?.timezone
  const [values, setValues] = useState({ start: wallOf(sim.now, tz).slice(0, 16), end: "", activity: "", reason: "" })
  const [confirmed, setConfirmed] = useState({ conditionsUnchanged: false, teamUnchanged: false, assessmentConfirmed: false })
  const iso = (v: string) => v ? instant(v, tz) : ""
  const input: RevalidationInput = { shiftStart: iso(values.start), shiftEnd: iso(values.end), newEnd: iso(values.activity), reason: values.reason, ...confirmed }
  const emitterSlots = ver.stages.filter((s) => s.kind === "emissao").flatMap((s) => s.slots.map((sl) => sl.id))
  const error = revalidationDenied(permit, form, signatures, emitterSlots, sim.personId ?? "", input, sim.now)
    ?? (input.newEnd ? windowLimitDenied(ver, permit.revalidation?.originalStart ?? permit.windowStart, input.newEnd) : null)
  const send = async () => {
    if (error || feedback.busy || sim.serverDown) return
    if (await feedback.run(() => acts.revalidate({ permitId: permit.id, personId: sim.personId!, ...input }))) {
      toast.success(t("electrical.toastTitle"), { description: t("electrical.toastSub") })
      onClose()
    }
  }
  return <PermitActDialog busy={feedback.busy} onClose={onClose}>
    <DialogHeader><DialogTitle>{t("electrical.revalidateShift")}</DialogTitle><DialogDescription>{t("electrical.revalidateDesc", { tz: tz ?? "" })}</DialogDescription></DialogHeader>
    <div className="flex flex-col gap-4 py-3">
      {([["start", "electrical.fld.start"], ["end", "electrical.fld.end"], ["activity", "electrical.fld.activity"]] as const).map(([key, lbl]) => <div key={key} className="min-w-0 space-y-1"><Label htmlFor={`reval-${key}`}>{t(lbl)}</Label><Input className="min-h-11 min-w-0 w-full" id={`reval-${key}`} type="datetime-local" value={values[key]} onChange={(e) => setValues({ ...values, [key]: e.target.value })} disabled={feedback.busy} /></div>)}
      <div className="space-y-1"><Label htmlFor="reval-reason">{t("work.justification")}</Label><Textarea id="reval-reason" maxLength={500} value={values.reason} onChange={(e) => setValues({ ...values, reason: e.target.value })} disabled={feedback.busy} /></div>
      {([["conditionsUnchanged", "electrical.chk.conditions"], ["teamUnchanged", "electrical.chk.team"], ["assessmentConfirmed", "electrical.chk.assessment"]] as const).map(([key, lbl]) => <Label key={key} className="flex min-h-11 items-start gap-2 type-body"><Checkbox checked={confirmed[key]} onCheckedChange={(v) => setConfirmed({ ...confirmed, [key]: v === true })} disabled={feedback.busy} /><span>{t(lbl)}</span></Label>)}
      <ActFeedback {...feedback} />
      {error && <p className="type-meta" role="status">{error.message}</p>}
    </div>
    <DialogFooter><Button variant="outline" disabled={feedback.busy} onClick={onClose}>{t("common.cancel")}</Button><Button disabled={!!error || sim.serverDown || feedback.busy} onClick={() => void send()}>{feedback.busy ? t("electrical.revalidating") : t("electrical.revalidate")}</Button></DialogFooter>
  </PermitActDialog>
}

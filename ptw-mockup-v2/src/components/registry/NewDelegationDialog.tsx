import { useId, useMemo, useState } from "react"
import type { Delegation, DelegationInput } from "@/core/delegation"
import { approvalsOf, delegateCandidates, delegators, lastDay, MAX_DAYS, plantScopes, windowOf } from "@/core/delegationView"
import { pathIds } from "@/core/permitView"
import { DEFAULT_TZ, dayOf } from "@/core/time"
import { uuidv7 } from "@/lib/id"
import { useRegistry } from "@/registry/store"
import { useSim } from "@/sim/SimProvider"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { dateBr } from "@/core/form"
import { FormDialog, SelectField, TextField } from "./forms"
import { DateInput } from "./DateInput"
import { useT } from "@/components/shell/i18n"

const ALL = "todas"
/** "AAAA-MM-DD" plus n days (calendar arithmetic, no time zone involved). */
const addDays = (day: string, n: number) => { const [y, m, d] = day.split("-").map(Number); const x = new Date(Date.UTC(y, m - 1, d + n)); return x.toISOString().slice(0, 10) }
const grid = "grid gap-x-4 gap-y-4 sm:grid-cols-2"

/**
 * SGI · Nova delegação: Delegante, Delegado, Início, Fim, Escopo (planta) e Observação. O PTW acrescenta a
 * aprovação (todas as do delegante, por padrão) e só oferece como delegado quem o banco aceitaria:
 * conta e cargo válidos no escopo para ao menos uma das aprovações cobertas.
 * SPEC 003: com `existing` (agendada), é "Editar delegação": tudo preenchido e editável, inclusive o delegante.
 */
export function NewDelegationDialog({ existing, busy, error, onSave, onClose }: { existing?: Delegation; busy: boolean; error?: string; onSave: (d: DelegationInput) => Promise<void>; onClose: () => void }) {
  const { t } = useT()
  const { state } = useRegistry(), sim = useSim()
  const tz = state.units[0]?.timezone ?? DEFAULT_TZ
  const today = dayOf(sim.now, tz)
  const [id] = useState(() => existing?.id ?? uuidv7())
  const [delegatorId, setDelegator] = useState(existing?.delegatorId ?? "")
  const [delegateId, setDelegate] = useState(existing?.delegateId ?? "")
  const [scope, setScope] = useState(existing?.scopeLocationId ?? ALL)
  const [slot, setSlot] = useState(existing?.slotId ?? ALL)
  const [start, setStart] = useState(existing ? dayOf(existing.startsAt, tz) : today)
  const [end, setEnd] = useState(existing ? lastDay(existing.endsAt, tz) : "")
  const [reason, setReason] = useState(existing?.reason ?? "")
  const [startProblem, setStartProblem] = useState<string | null>(null)
  const [endProblem, setEndProblem] = useState<string | null>(null)
  const startId = useId(), endId = useId()

  const owners = useMemo(() => delegators(state.people, state.templates), [state.people, state.templates])
  const approvals = useMemo(() => (delegatorId ? approvalsOf(state.templates, delegatorId) : []), [state.templates, delegatorId])
  const covered = slot === ALL ? approvals : approvals.filter((a) => a.slot.id === slot)
  const path = scope === ALL ? [] : pathIds(state.locations, scope)
  const candidates = delegatorId ? delegateCandidates(state.people, covered, delegatorId, path, today, sim.now) : []
  const plants = plantScopes(state.locations)
  const window = start && end ? windowOf(start, end, sim.now, tz) : null
  const windowError = window && "error" in window ? window.error : undefined
  const missing = [
    !delegatorId && t("nd.mDelegator"), !candidates.some((c) => c.id === delegateId) && t("nd.mDelegate"), !start && t("nd.mStart"), !end && t("nd.mEnd"), !reason.trim() && t("nd.mReason"),
  ].filter(Boolean) as string[]
  const valid = !missing.length && !!window && !windowError && !startProblem && !endProblem && !busy

  const save = async () => {
    if (!window || "error" in window) return
    await onSave({ id, slotId: slot === ALL ? null : slot, delegatorId, delegateId, scopeLocationId: scope === ALL ? null : scope, startsAt: window.startsAt, endsAt: window.endsAt, reason: reason.trim() })
  }
  const noCandidates = !!delegatorId && !candidates.length

  return (
    <FormDialog open wide onOpenChange={(o) => !o && onClose()} title={existing ? t("nd.editTitle") : t("nd.newTitle")} description={t("nd.desc")}
      meta={existing ? t("nd.metaExisting", { date: dateBr(dayOf(existing.startsAt, tz)), days: MAX_DAYS }) : t("nd.metaNew", { days: MAX_DAYS })}
      valid={valid} missing={missing} submitLabel={existing ? t("nd.saveChanges") : t("nd.createDelegation")} savingLabel={existing ? t("nd.saving") : t("nd.creating")} onSubmit={save}>
      <div className={grid}>
        <SelectField label={t("nd.delegator")} value={delegatorId} placeholder={t("nd.selectPlaceholder")} onChange={(v) => { setDelegator(v); setDelegate(""); setSlot(ALL) }}
          options={owners.map((p) => ({ value: p.id, label: p.name }))}
          description={owners.length ? (existing ? t("nd.delegatorChangeClears") : undefined) : t("nd.noApprovers")} />
        <SelectField label={t("nd.delegate")} value={delegateId} placeholder={delegatorId ? t("nd.selectPlaceholder") : t("nd.pickDelegatorFirst")} onChange={setDelegate}
          options={candidates.map((p) => ({ value: p.id, label: p.name }))}
          error={noCandidates ? t("nd.noCandidates") : undefined}
          description={noCandidates ? undefined : t("nd.needRole")} />
        <Field>
          <FieldLabel htmlFor={startId}>{t("nd.start")}</FieldLabel>
          <DateInput id={startId} label={t("nd.start")} value={start || undefined} onChange={(v) => setStart(v ?? "")} onProblem={setStartProblem} today={today} min={today} />
        </Field>
        <Field>
          <FieldLabel htmlFor={endId}>{t("nd.end")}</FieldLabel>
          <DateInput id={endId} label={t("nd.end")} value={end || undefined} onChange={(v) => setEnd(v ?? "")} onProblem={setEndProblem} invalid={!!windowError}
            min={start && start > today ? start : today} max={addDays(start && start > today ? start : today, MAX_DAYS - 1)} rangeFrom={start || undefined} />
          {windowError ? <p role="alert" className="type-meta text-st-stop-fg">{windowError}</p> : <FieldDescription>{t("nd.endInclusive")}</FieldDescription>}
        </Field>
        <div className="sm:col-span-2">
          <SelectField label={t("nd.scopePlant")} value={scope} onChange={(v) => { setScope(v); setDelegate("") }}
            options={[{ value: ALL, label: t("nd.allPlants") }, ...plants.map((p) => ({ value: p.id, label: p.name }))]}
            description={scope === ALL ? t("nd.scopeAllNote") : undefined} />
        </div>
        {approvals.length > 1 && (
          <div className="sm:col-span-2">
            <SelectField label={t("nd.approval")} value={slot} onChange={(v) => { setSlot(v); setDelegate("") }}
              options={[{ value: ALL, label: t("nd.allApprovals", { n: approvals.length }) }, ...approvals.map((a) => ({ value: a.slot.id, label: a.label }))]} />
          </div>
        )}
        {approvals.length === 1 && <p className="type-meta sm:col-span-2">{t("nd.coveredApproval", { label: approvals[0].label })}</p>}
        <div className="sm:col-span-2">
          <TextField label={t("nd.observation")} value={reason} onChange={setReason} placeholder={t("nd.observationPlaceholder")} maxLength={500} />
        </div>
      </div>
      {error && <p role="alert" className="type-body text-st-stop-fg">{error}</p>}
    </FormDialog>
  )
}

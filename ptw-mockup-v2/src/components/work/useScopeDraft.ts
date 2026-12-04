/**
 * The PT's request data being filled in (Nova PT / Editar rascunho, and etapa 1 · Escopo of the wizard):
 * the fields, what the registry says about them and the draft autosave (SPEC 014). One source for both
 * screens; the decisions live in core (`draftScope`, `draftSave`, `eligibility`, `equipmentLock`).
 */
import { useMemo, useState } from "react"
import { useLocationsWithAssets } from "@/data/hooks"
import { choosable } from "@/core/locationPicker"
import { addMinutes, instant, wallOf } from "@/core/time"
import { personIneligible } from "@/core/eligibility"
import { pathIds } from "@/core/permitView"
import { equipmentHolders, holdsEquipment } from "@/core/equipmentLock"
import { permitName } from "@/core/permitFormat"
import { PERMIT_STATE_LABEL } from "@/core/permitState"
import { scopeProblems, windowProblem as windowOf } from "@/core/draftScope"
import type { DraftFields } from "@/core/draftSave"
import { uuidv7 } from "@/lib/id"
import type { Permit } from "@/permit/types"
import { usePermits } from "@/permit/store"
import { useRegistry } from "@/registry/store"
import { useSim } from "@/sim/SimProvider"
import { equipmentOf } from "./useMyWork"
import { useDraftAutosave } from "./useDraftAutosave"

export function useScopeDraft(permit: Permit | undefined, onCreated?: (id: string) => void, startTemplateId?: string) {
  const { state } = useRegistry()
  const { permits } = usePermits()
  const sim = useSim()
  const [id] = useState(uuidv7)
  // O modelo já escolhido na modal de abertura (#nova-pt), senão o único ativo (sem diálogo, sem flash).
  const [templateId, setTemplate] = useState(() => {
    if (permit) return permit.templateId
    const active = state.templates.filter((t) => t.versions.some((v) => v.status === "ativa"))
    if (startTemplateId && active.some((t) => t.id === startTemplateId)) return startTemplateId
    return active.length === 1 ? active[0].id : ""
  })
  const [locationId, setLocationId] = useState(permit?.locationId ?? "")
  const [scope, setScope] = useState(permit?.scope ?? "")
  const [start, setStart] = useState(() => wallOf(permit?.windowStart ?? sim.now, sim.tz).slice(0, 16))
  const [end, setEnd] = useState(() => wallOf(permit?.windowEnd ?? addMinutes(sim.now, 120, sim.tz), sim.tz).slice(0, 16))
  const [assetIds, setAssetIds] = useState<string[]>(permit?.assetIds ?? [])
  const [team, setTeam] = useState<Record<string, string[]>>(permit?.team ?? {})
  const templates = state.templates.filter((t) => t.versions.some((v) => v.status === "ativa"))
  const template = state.templates.find((t) => t.id === templateId)
  const version = template?.versions.find((v) => permit ? v.id === permit.versionId : v.status === "ativa")
  // SPEC 017: only places with active assets the model accepts; a draft whose place stopped qualifying says so and waits.
  const places = useLocationsWithAssets(version?.assetTypeIds ?? [])
  const chosenPlace = state.locations.find((l) => l.id === locationId)
  const placeLost = !!locationId && !!version && !places.loading && !places.error && !(chosenPlace && choosable(chosenPlace, state.locationTypes, version.locationTypeIds, places.counts))
  const roleIds = [...new Set(version?.stages.flatMap((stage) => stage.slots.flatMap((slot) => slot.roleIds)) ?? [])]
  const placePath = locationId ? pathIds(state.locations, locationId) : null
  const locationName = chosenPlace?.name ?? null
  // Everyone already chosen who no longer qualifies: sending waits until they are replaced (SPEC 015).
  const teamProblem = !placePath ? "" : Object.entries(team).flatMap(([roleId, ids]) => ids.map((personId) => ({ roleId, personId }))).map(({ roleId, personId }) => {
    const person = state.people.find((p) => p.id === personId), bad = personIneligible(person, roleId, placePath, sim.today, sim.now)
    return bad ? `Troque ${person?.name ?? "a pessoa"} na equipe: ${bad}.` : ""
  }).find(Boolean) ?? ""
  // Only a whole "AAAA-MM-DDTHH:mm" is a moment: a date or time cleared half-way is not (and must not throw while rendering).
  const inst = (v: string) => (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v) ? instant(v, sim.tz) : "")
  const windowProblem = windowOf(inst(start), inst(end))
  // PTW10, said while choosing: the chosen assets another open PT already holds (none when the model does not hold equipment).
  const holds = useMemo(() => {
    if (!version) return []
    const eq = equipmentOf(state)
    return equipmentHolders({ id: permit?.id ?? id, assetIds, versionId: version.id }, permits, eq.relations, eq.partOf, eq.free)
  }, [version, state, permit?.id, id, assetIds, permits])
  /** Before choosing (prevent the error): the open PT that holds each asset directly, read once from the list.
   *  "Parte de" chains are checked after marking (holds above), as the API does. */
  const heldBy = useMemo(() => {
    const m = new Map<string, { id: string; number: string }>()
    if (!version?.holdsEquipment) return m
    const { free } = equipmentOf(state)
    for (const p of permits) if (p.id !== (permit?.id ?? id) && p.number && holdsEquipment(p, free)) for (const a of p.assetIds) m.set(a, { id: p.id, number: p.number })
    return m
  }, [version, state, permits, permit?.id, id])
  // The requester signs the Solicitação: not allowed at this place (PTW08 at Enviar) is said on the place, not after filling the stage.
  const sol = version?.stages.find((s) => s.kind === "solicitacao") ?? version?.stages[0]
  const slot0 = sol?.slots[0]
  const meP = state.people.find((p) => p.id === sim.personId) // only the requester edits the Escopo
  const meBad = placePath && slot0 && meP ? personIneligible(meP, slot0.kind === "cargo" || slot0.delegable ? slot0.roleIds : null, placePath, sim.today, sim.now) : null
  const requesterProblem = meBad ? `Você não pode solicitar PT neste local: ${meBad}.` : ""
  const held = holds.map((h) => `${state.assets.find((a) => a.id === h.asset)?.code ?? "O ativo"} já está na ${permitName(h.holder)} (${PERMIT_STATE_LABEL[h.holder.state]}).`)
  /** The PTs holding a chosen asset, as links for the sentences above (HolderText). */
  const holders = holds.flatMap((h) => (h.holder.number ? [{ id: h.holder.id, number: h.holder.number }] : []))
  const fields: DraftFields = { templateId, locationId, scope, windowStart: inst(start), windowEnd: inst(end), assetIds, team }
  const autosave = useDraftAutosave({ id, existing: !!permit, fields, versionId: version?.id, blocked: windowProblem || teamProblem, onCreated })
  const problems = scopeProblems({ templateId, scope, locationId, placeLost, assetIds, windowStart: fields.windowStart, windowEnd: fields.windowEnd, maxWindowHours: version?.maxWindowHours, teamProblem, held, requesterProblem })
  /** Changing the model empties what depended on it (place, assets, team). */
  const setTemplateId = (v: string) => { setTemplate(v); setLocationId(""); setAssetIds([]); setTeam({}) }
  return {
    templates, template, version, places, placeLost, roleIds, placePath, locationName,
    templateId, setTemplateId, locationId, setLocationId, scope, setScope, start, setStart, end, setEnd, assetIds, setAssetIds, team, setTeam,
    /** The window as instants ("" while a date or time is not whole). */
    startAt: fields.windowStart, endAt: fields.windowEnd,
    windowProblem, teamProblem, autosave, problems, holders, heldBy,
    /** Nothing stops the scope (the wizard also waits for the draft to exist before opening the next stage). */
    complete: problems.length === 0,
  }
}
export type ScopeDraft = ReturnType<typeof useScopeDraft>

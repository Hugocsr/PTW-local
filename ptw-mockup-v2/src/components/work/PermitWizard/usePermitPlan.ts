import { useMemo } from "react"
import { isFinalState, pathIds, railOf, type StageView } from "@/core/permitView"
import { planSign, type SignPlan } from "@/core/signing"
import { usePlaceProblem } from "@/data/hooks"
import type { Permit } from "@/permit/types"
import { usePermits } from "@/permit/store"
import { label, useRegistry } from "@/registry/store"
import type { TemplateVersion } from "@/registry/types"
import { useSim } from "@/sim/SimProvider"
import { equipmentOf } from "../useMyWork"

/**
 * Where a permit stands for the person looking at it: the rail of its stages and their sign plan (the
 * same rules as the PT page: `railOf`, `planSign`). `myStage` is the stage this person fills in and
 * signs now; a draft or a returned PT is only ever the requester's.
 */
export function usePermitPlan(permit: Permit | undefined, ver: TemplateVersion | undefined): { rail: StageView[]; plan: SignPlan | null; myStage: string | null; submit: boolean } {
  const { state } = useRegistry()
  const store = usePermits()
  const sim = useSim()
  const rail = useMemo(
    () => (permit && ver ? railOf(permit, ver, store.signatures, state.people, state.locations, sim.today, sim.now, state.delegations) : []),
    [permit, ver, store.signatures, state.people, state.locations, sim.today, sim.now, state.delegations],
  )
  const placeProblem = usePlaceProblem(permit, ver)
  const me = state.people.find((p) => p.id === sim.personId)
  // A finished PT has nothing left to sign (as on the PT page): it opens read-only where it stopped.
  if (!permit || !ver || !me || isFinalState(permit.state)) return { rail, plan: null, myStage: null, submit: false }
  const plan = planSign({ permit, ver, rail, placeProblem, permits: store.permits, signer: me, roleLabel: (id) => label(state.roleTypes, id), now: sim.now, today: sim.today, timezone: state.units[0]?.timezone, serverDown: sim.serverDown, equipment: equipmentOf(state), people: state.people, form: store.formOf(permit, ver), pathIds: pathIds(state.locations, permit.locationId), lists: state.optionLists })
  const submit = permit.state === "rascunho" || permit.state === "devolvida"
  const mine = !!plan.slot && plan.slot.eligible.some((e) => e.person.id === me.id) && !plan.slot.signed.some((g) => g.personId === me.id) && (!submit || me.id === permit.authorId)
  return { rail, plan, myStage: mine ? plan.stageId : null, submit }
}

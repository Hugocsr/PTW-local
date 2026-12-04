import { useMemo } from "react"
import { toast } from "sonner"
import { pathIds, type StageView } from "@/core/permitView"
import { toastFor } from "@/core/ptwErrors"
import type { Permit } from "@/permit/types"
import { usePermits } from "@/permit/store"
import { useRegistry } from "@/registry/store"
import type { Stage, TemplateVersion } from "@/registry/types"
import { useSim } from "@/sim/SimProvider"
import { RequiredLegend } from "@/components/ui/required"
import { FillContext, FormFilesContext, type FormFiles } from "../../registry/FormFill"
import { StageCard, type StageCardStatus } from "../StageCard"
import { StageSignatures } from "../PermitFormTab"

/**
 * One model stage of the wizard, open below the rail: the same stage card as the PT page. Editable only
 * for whoever has the turn (and the server is up, and no parallel signer sealed it); everyone else reads
 * it. The act itself (Enviar, Assinar) lives in the page's action bar, not here.
 */
export function StageStep({ permit, ver, stage, n, status, view, editing }: {
  permit: Permit; ver: TemplateVersion; stage: Stage; n: number; status: StageCardStatus; view: StageView | undefined; editing: boolean
}) {
  const { state } = useRegistry()
  const store = usePermits()
  const sim = useSim()
  const form = store.formOf(permit, ver)
  const path = useMemo(() => pathIds(state.locations, permit.locationId), [state.locations, permit.locationId])
  // The PT's files: answers keep attachment ids; a capture is stored (SHA-256 of its bytes) before it is answered.
  const files = useMemo<FormFiles>(() => ({
    permitId: permit.id,
    attachments: store.attachments.filter((a) => a.permitId === permit.id),
    urlOf: store.urlOf,
    capture: async (itemId, kind, file) => {
      const att = await store.capture(permit.id, sim.personId, itemId, kind, file)
      if (!att) toast.error("Arquivo não guardado", { description: "Tipo de arquivo não aceito ou sem servidor." })
      return att
    },
  }), [store, permit.id, sim.personId])
  return (
    <div className="flex flex-col gap-4">
      <FormFilesContext.Provider value={files}>
        <FillContext.Provider value={{ assetIds: permit.assetIds, pathIds: path }}>
          <ol className="flex flex-col">
            <StageCard n={n} stage={stage} stages={ver.stages} sections={form.sections.filter((s) => s.stageId === stage.id)} answers={permit.answers}
              status={status} turn={editing ? "Sua vez" : undefined} editing={editing} actor={{ id: sim.personId, now: sim.now }}
              onAnswer={(itemId, value) => {
                // Refused on save (e.g. a person not eligible, PTW08): nothing is written and the reason shows.
                const denied = store.answer({ permitId: permit.id, personId: sim.personId, itemId, value })
                if (denied) { const t = toastFor(denied); toast.error(t.title, { description: denied.message }) }
              }}
              signatures={view && <StageSignatures permit={permit} view={view} form={form} />} />
          </ol>
        </FillContext.Provider>
      </FormFilesContext.Provider>
      {editing && <RequiredLegend />}
    </div>
  )
}

import { useEffect, useState } from "react"
import { Page, PageHeader } from "@/components/shell/Page"
import { useData, useDataMode } from "@/data/context"
import { useSim } from "@/sim/SimProvider"
import { usePermits } from "@/permit/store"
import { ScenarioDock } from "./ScenarioDock"
import { WizardBody } from "./WizardBody"

/**
 * The PT as one wizard (`#nova-pt`, `#pt/<id>/<aba>`; SPEC 039): a new request, or an existing PT
 * once it is loaded (the form starts from its saved values, so the body mounts only then).
 */
export function PermitWizardView({ id, tab, startTemplate }: { id?: string; /** The tab named in the address (`#pt/<id>/<aba>`). */ tab?: string; /** Modelo escolhido na modal de abertura (#nova-pt/novo/<modelo>), para a nova PT já começar com ele. */ startTemplate?: string }) {
  const port = useData()
  const { permits } = usePermits()
  // Another person is another page: nothing typed by the one before is saved, or shown, as theirs.
  const { personId } = useSim()
  // Review scenarios (switch person, server down) are a demo tool: never with the API.
  const dock = useDataMode() === "memoria" ? <ScenarioDock /> : null
  const [loaded, setLoaded] = useState<{ id: string; error: string } | null>(null)
  useEffect(() => {
    if (!id) return
    let live = true
    void port.permits.load(id).then(() => { if (live) setLoaded({ id, error: "" }) }, (e: unknown) => {
      if (live) setLoaded({ id, error: e && typeof e === "object" && "message" in e ? String(e.message) : "O servidor não respondeu" })
    })
    return () => { live = false }
  }, [id, port])
  if (!id) return <><WizardBody key={personId} permit={undefined} startTemplate={startTemplate} />{dock}</>
  // SPEC 014: a draft is its requester's only; to anyone else it does not exist (as the API answers 404).
  const found = permits.find((p) => p.id === id)
  const permit = found && found.state === "rascunho" && found.authorId !== personId ? undefined : found
  if (!permit) return <><Page><PageHeader title={loaded?.id !== id ? "Carregando PT…" : loaded.error ? "Não foi possível abrir a PT" : "PT não encontrada"} meta={loaded?.id === id ? loaded.error || "O endereço não corresponde a nenhuma PT." : undefined} /></Page>{dock}</>
  return <><WizardBody key={`${permit.id}|${personId}`} permit={permit} tab={tab} />{dock}</>
}

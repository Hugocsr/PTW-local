import { useState } from "react"
import { FlaskConicalIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useData } from "@/data/context"
import { equipmentHolders } from "@/core/equipmentLock"
import { permitName } from "@/core/permitFormat"
import { PERMIT_STATE_LABEL, type PermitState } from "@/core/permitState"
import { railOf, waitsFor } from "@/core/permitView"
import { needsResume, resumeCandidates } from "@/core/stopResume"
import type { Permit } from "@/permit/types"
import { usePermits } from "@/permit/store"
import { useRegistry } from "@/registry/store"
import { useSim } from "@/sim/SimProvider"
import { navigate } from "../nav"
import { equipmentOf } from "../useMyWork"

/*
 * TEMPORARY (review of the wizard, local demo only): a corner panel to jump between the situations a PT goes
 * through, as whom, and with the server up or down. Also holds the link to the current version (compare). Deleted with the -v2 routes.
 */

const ORDER: PermitState[] = ["rascunho", "devolvida", "em_analise", "emitida", "ativa", "suspensa", "entregue", "expirada", "encerrada", "cancelada"]

/** Shown only in the local demo (memory data); never in the product. */
export function ScenarioDock() {
  const port = useData()
  if (!(import.meta.env.DEV && import.meta.env.MODE === "demo" && port.mode === "memoria")) return null
  return <Dock />
}

function Dock() {
  const port = useData()
  const { state } = useRegistry()
  const store = usePermits()
  const sim = useSim()
  const [open, setOpen] = useState(false)
  const verOf = (p: Permit) => state.templates.find((t) => t.id === p.templateId)?.versions.find((v) => v.id === p.versionId)
  const nameOf = (id: string) => state.people.find((x) => x.id === id)?.name ?? "—"
  /** Who acts now on this PT (the author for a draft; whoever the rail waits for; nobody when it is over). */
  const turnOf = (p: Permit): string | null => {
    const ver = verOf(p)
    if (!ver) return null
    const rail = railOf(p, ver, store.signatures, state.people, state.locations, sim.today, sim.now, state.delegations)
    const resumers = needsResume(p) ? resumeCandidates(p, ver, state.people, state.locations, sim.today, sim.now) : []
    return state.people.find((x) => waitsFor(p, rail, x.id, resumers))?.id ?? null
  }
  const go = (hash: string, personId?: string | null) => {
    if (personId && personId !== sim.personId) port.session.setPerson(personId)
    navigate(hash)
    setOpen(false)
  }
  const current = store.permits.find((p) => window.location.hash.includes(p.id))
  const others = current ? state.people.filter((x) => x.id !== current.authorId && x.id !== turnOf(current)) : []
  const byState = ORDER.map((s) => ({ s, list: store.permits.filter((p) => p.state === s) }))
  // Assets another open PT holds: choosing one in a Nova PT shows the "equipamento preso" problem (PTW10).
  const eq = equipmentOf(state)
  const held = store.permits.filter((p) => p.state !== "rascunho").flatMap((p) => equipmentHolders({ id: "x", assetIds: p.assetIds, versionId: p.versionId }, store.permits, eq.relations, eq.partOf, eq.free).slice(0, 1)).slice(0, 3)
    .map((h) => `${state.assets.find((a) => a.id === h.asset)?.code ?? "?"} (${permitName(h.holder)})`)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" className="fixed right-4 bottom-24 z-40 min-h-11 gap-2 rounded-full shadow-elev-2 md:min-h-9 print:hidden" aria-label="Cenários de revisão">
          <FlaskConicalIcon data-icon="inline-start" />Cenários
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" side="top" className="flex max-h-[min(36rem,80vh)] w-[min(24rem,calc(100vw-2rem))] flex-col gap-4 overflow-y-auto">
        <div className="flex flex-col gap-1">
          <p className="type-section">Cenários de revisão</p>
          <p className="type-meta">Versão nova em avaliação, só na demonstração local. Você está como <strong className="text-foreground">{nameOf(sim.personId)}</strong>.</p>
          {/* The comparison link lives here, not on the page: the page shows only what the product will. */}
          <Button asChild variant="link" className="h-auto min-h-11 w-fit px-0 md:min-h-9"><a href={current ? `#pt/${current.id}/etapas` : "#nova-pt"} onClick={() => setOpen(false)}>Ver versão atual{current ? " desta PT" : ""}</a></Button>
        </div>

        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="sc-down">Servidor fora do ar</Label>
          <Switch id="sc-down" checked={sim.serverDown} onCheckedChange={(v) => port.session.setServerDown?.(v)} />
        </div>

        {current && (
          <section className="flex flex-col gap-2" aria-labelledby="sc-as">
            <p id="sc-as" className="type-label">Ver esta PT como</p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={() => go(window.location.hash.slice(1), current.authorId)}>Solicitante · {nameOf(current.authorId)}</Button>
              {turnOf(current) && <Button size="sm" variant="outline" onClick={() => go(window.location.hash.slice(1), turnOf(current))}>A vez · {nameOf(turnOf(current)!)}</Button>}
            </div>
            <Select value="" onValueChange={(v) => go(window.location.hash.slice(1), v)}>
              <SelectTrigger size="sm" className="w-full"><SelectValue placeholder="Outra pessoa (sem papel nesta PT)" /></SelectTrigger>
              <SelectContent><SelectGroup>{others.map((x) => <SelectItem key={x.id} value={x.id}>{x.name}</SelectItem>)}</SelectGroup></SelectContent>
            </Select>
          </section>
        )}

        <section className="flex flex-col gap-2" aria-labelledby="sc-new">
          <p id="sc-new" className="type-label">Nova PT</p>
          <Button size="sm" variant="outline" className="justify-start" onClick={() => go("nova-pt-v2")}>Do zero (como {nameOf(sim.personId)})</Button>
          <p className="type-meta">Para ver erros no Escopo: apague a data ou a hora, ponha o fim antes do início, ou escolha um ativo já preso{held.length ? `: ${held.join(", ")}` : ""}.</p>
        </section>

        {byState.map(({ s, list }) => (
          <section key={s} className="flex flex-col gap-1" aria-labelledby={`sc-${s}`}>
            <p id={`sc-${s}`} className="type-label">{PERMIT_STATE_LABEL[s]}</p>
            {list.length === 0 ? <p className="type-meta">Sem exemplo na demonstração.</p> : list.map((p) => {
              const who = turnOf(p) ?? p.authorId
              return (
                <button key={p.id} type="button" onClick={() => go(`pt-v2/${p.id}`, who)}
                  className="flex min-h-11 flex-col items-start rounded-md px-2 py-1.5 text-left hover:bg-surface-well focus-visible:outline-2 focus-visible:outline-ring md:min-h-9">
                  <span className="type-body w-full truncate">{p.number ?? "Rascunho"} · {p.scope}</span>
                  <span className="type-meta">como {nameOf(who)}{turnOf(p) ? " (a vez)" : " (solicitante)"}{p.holdReason ? " · parada" : ""}</span>
                </button>
              )
            })}
          </section>
        ))}
      </PopoverContent>
    </Popover>
  )
}

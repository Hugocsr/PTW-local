import { useState } from "react"
import { PlusIcon, TagIcon, XIcon } from "lucide-react"
import { uuidv7 } from "@/lib/id"
import { MOMENT_LABEL, RESERVED_STATUS_MESSAGE, STATUS_COLORS, STATUS_PER_MOMENT, stageStatusIds, statusLabelReserved, withStageStatuses } from "@/core/businessStatus"
import type { Stage, StatusMoment } from "@/registry/modelTypes"
import type { StatusColor, TypeDef } from "@/registry/types"
import { useRegistry } from "@/registry/store"
import { useSim } from "@/sim/SimProvider"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Command, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { ColorGrid, StatusChip } from "@/components/shell/BusinessStatus"
import { StageGroupHeading } from "./common"
import { TONE_TEXT } from "@/components/shell/Status"

const MOMENTS: StatusMoment[] = ["chegada", "conclusao"]

/**
 * SPEC 025 · the stage's third area in the Fluxo, beside Preencher and Assinar: the Status da PT shown
 * while this stage is the current one and once it is done (up to 3 each). "+ Novo status" creates one in
 * the catalog (name + colour) and ties it here. Labels only: no rule reads them.
 */
export function StageStatusArea({ stage, onChange }: { stage: Stage; onChange: (next: Stage) => void }) {
  const { state } = useRegistry()
  const total = stage.statuses?.length ?? 0
  return (
    <div className="flex flex-col gap-2">
      <StageGroupHeading icon={TagIcon} label="Status da PT">
        <span className="type-meta tabular-nums">{total === 0 ? "opcional" : `${total} ${total === 1 ? "status" : "status"}`}</span>
      </StageGroupHeading>
      {/* Mesma caixa das seções/assinaturas: o Status fica dentro de um card, não solto (pedido da usuária). */}
      <div className="rounded-lg border bg-card p-3 md:p-4">
        <div className="grid min-w-0 gap-3 @2xl:grid-cols-2">
          {MOMENTS.map((m) => (
            <MomentRow key={m} moment={m} stage={stage} catalog={state.statusTypes}
              onChange={(ids) => onChange(withStageStatuses(stage, m, ids))} />
          ))}
        </div>
      </div>
    </div>
  )
}

function MomentRow({ moment, stage, catalog, onChange }: { moment: StatusMoment; stage: Stage; catalog: TypeDef[]; onChange: (ids: string[]) => void }) {
  const ids = stageStatusIds(stage, moment)
  const chosen = ids.map((id) => catalog.find((t) => t.id === id)).filter((t): t is TypeDef => !!t)
  const full = ids.length >= STATUS_PER_MOMENT
  const label = MOMENT_LABEL[moment]
  return (
    <div role="group" aria-label={`${label} (${stage.name})`} className="flex min-w-0 flex-col gap-1.5">
      <span className="type-label">{label}</span>
      <div className="flex min-h-11 flex-wrap items-center gap-1.5 md:min-h-9">
        {chosen.length === 0 && <span className="type-meta">Nenhum</span>}
        {chosen.map((t) => (
          <span key={t.id} className="inline-flex items-center">
            <StatusChip type={t} muted={!t.active} />
            <Button type="button" variant="ghost" size="icon" className="size-11 md:size-8" aria-label={`Tirar ${t.label} de “${label}”`} onClick={() => onChange(ids.filter((x) => x !== t.id))}><XIcon /></Button>
          </span>
        ))}
        {!full && <AddStatus taken={ids} catalog={catalog} momentLabel={label} onPick={(id) => onChange([...ids, id])} />}
      </div>
      {full && <span className="type-meta">No máximo {STATUS_PER_MOMENT} status por momento.</span>}
    </div>
  )
}

/** "+ Status": search the catalog, or create a new status (name + colour) and tie it here. */
function AddStatus({ taken, catalog, momentLabel, onPick }: { taken: string[]; catalog: TypeDef[]; momentLabel: string; onPick: (id: string) => void }) {
  const { addType } = useRegistry()
  const sim = useSim()
  const [open, setOpen] = useState(false)
  const [creating, setCreating] = useState<null | { label: string; color: StatusColor }>(null)
  const [busy, setBusy] = useState(false)
  const [search, setSearch] = useState("")
  const options = catalog.filter((t) => t.active && !taken.includes(t.id)).sort((a, b) => a.label.localeCompare(b.label, "pt-BR"))
  const used = (c: StatusColor) => catalog.filter((t) => t.color === c).length
  const freshColor = () => [...STATUS_COLORS].sort((a, b) => used(a) - used(b))[0]
  const name = creating?.label.trim() ?? ""
  const problem = !creating ? null : !name ? "Informe um nome." : name.length > 80 ? "No máximo 80 caracteres."
    : catalog.some((t) => t.label.trim().toLowerCase() === name.toLowerCase()) ? "Já existe um status com este nome: escolha-o na lista."
    : statusLabelReserved(name) ? `${RESERVED_STATUS_MESSAGE}.` : null
  const create = async () => {
    if (!creating || problem || busy) return
    setBusy(true)
    const id = uuidv7()
    const ok = await addType("statusTypes", name, { id, color: creating.color })
    setBusy(false)
    if (!ok) return
    onPick(id)
    setCreating(null)
    setOpen(false)
  }
  return (
    <Popover open={open} onOpenChange={(o) => { setOpen(o); if (!o) { setCreating(null); setSearch("") } }}>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" className="min-h-11 border-dashed md:min-h-8" aria-label={`Adicionar status em “${momentLabel}”`}><PlusIcon data-icon="inline-start" />Status</Button>
      </PopoverTrigger>
      <PopoverContent align="start" collisionPadding={16} className="w-80 max-w-[calc(100vw-2rem)] p-1">
        {creating ? (
          <form className="flex flex-col gap-3 p-2" onSubmit={(e) => { e.preventDefault(); void create() }}>
            <p className="type-subtitle">Novo status</p>
            <label className="flex flex-col gap-1.5">
              <span className="type-label">Nome</span>
              <Input autoFocus value={creating.label} maxLength={80} aria-invalid={!!problem && creating.label !== ""} className="min-h-11 md:min-h-9"
                onChange={(e) => setCreating({ ...creating, label: e.target.value })} placeholder="Ex.: Aguardando EHS" />
            </label>
            {problem && creating.label !== "" && <p className={cn("type-meta", TONE_TEXT.stop)}>{problem}</p>}
            <div className="flex flex-col gap-1.5"><span className="type-label">Cor</span><ColorGrid value={creating.color} onPick={(color) => setCreating({ ...creating, color })} /></div>
            <p className="type-meta">Entra no catálogo Status da PT e fica ligado a esta etapa. Só identifica o processo: não muda estado nem regra.</p>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" className="min-h-11 md:min-h-9" onClick={() => setCreating(null)}>Voltar</Button>
              <Button type="submit" className="min-h-11 md:min-h-9" disabled={!!problem || busy || sim.serverDown}>{busy ? "Criando…" : "Criar e usar"}</Button>
            </div>
          </form>
        ) : (
          <Command>
            <CommandInput autoFocus value={search} onValueChange={setSearch} placeholder="Buscar ou criar status" aria-label="Buscar status no catálogo" className="h-full" />
            <CommandList>
              {options.length > 0 && (
                <CommandGroup heading="Catálogo">
                  {options.map((t) => (
                    <CommandItem key={t.id} value={`${t.label} ${t.id}`} onSelect={() => { onPick(t.id); setOpen(false) }} className="min-h-11 md:min-h-9">
                      <StatusChip type={t} />
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
              <CommandGroup forceMount>
                <CommandItem forceMount value="__novo__" onSelect={() => setCreating({ label: search.trim(), color: freshColor() })} className="min-h-11 md:min-h-9">
                  <PlusIcon />{search.trim() ? `Novo status “${search.trim()}”…` : "Novo status…"}
                </CommandItem>
              </CommandGroup>
            </CommandList>
          </Command>
        )}
      </PopoverContent>
    </Popover>
  )
}

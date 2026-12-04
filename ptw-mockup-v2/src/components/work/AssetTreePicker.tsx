import { useMemo, useState } from "react"
import { ChevronRightIcon, LockIcon } from "lucide-react"
import { AssetIcon } from "@/components/shell/TypeIcon"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { FieldDescription } from "@/components/ui/field"
import { attrText } from "@/core/assetAttrs"
import { matches, partOfKindIds, partParents, pickForest, type EquipNode } from "@/core/assetTree"
import { useLocationAssets } from "@/data/hooks"
import { cn } from "@/lib/utils"
import { label, useRegistry } from "@/registry/store"
import type { Asset } from "@/registry/types"

type Node = EquipNode
const textOf = (a: Asset) => [a.code, a.name, ...a.aliases, attrText(a.attrs, "equnr"), attrText(a.attrs, "tplnr")]

/**
 * The assets of the chosen place as the tree of Gestão de Ativos: an asset that "é parte de" another shows
 * under it (any depth), and each one the model accepts can be chosen, parent or child. Assets of a type the
 * model does not take, or inactive, are left out unless something below them can be chosen; then they show
 * disabled, to keep the path. A line says how many were left out and which types the model takes.
 */
export function AssetTreePicker({ id, locationId, query, selected, assetTypeIds, onToggle, heldBy }: {
  id: string
  locationId: string
  query: string
  selected: readonly string[]
  /** The model's accepted asset types; empty = any. */
  assetTypeIds: readonly string[]
  onToggle: (assetId: string, checked: boolean) => void
  /** The open PT holding an asset: its row says so and cannot be ticked (one equipment, one open PT); one already
   *  ticked stays enabled so it can be unticked. Neutral with a lock: a block by another PT, not an error. */
  heldBy?: ReadonlyMap<string, { id: string; number: string }>
}) {
  const { state } = useRegistry()
  const loaded = useLocationAssets(locationId)
  const parents = useMemo(() => partParents(state.relations, partOfKindIds(state.relationKinds)), [state.relations, state.relationKinds])
  const ok = (a: Asset) => a.status === "ativo" && (assetTypeIds.length === 0 || assetTypeIds.includes(a.typeId))

  const { forest, hidden } = useMemo(() => ({
    forest: pickForest(loaded.items, parents, ok, (a) => matches(query, ...textOf(a))),
    hidden: loaded.items.filter((a) => !ok(a)).length,
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [loaded.items, parents, query, assetTypeIds])

  // Open by default: the path to what is chosen; with a search, everything that stayed.
  const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set(selected.flatMap((s) => { const out: string[] = []; let p = parents.get(s); while (p && !out.includes(p)) { out.push(p); p = parents.get(p) } return out })))
  const isOpen = (n: Node) => query.trim().length > 0 || open.has(n.asset.id)
  const toggle = (assetId: string) => setOpen((o) => { const n = new Set(o); if (n.has(assetId)) n.delete(assetId); else n.add(assetId); return n })

  if (loaded.loading && loaded.items.length === 0) return <p role="status" className="type-meta">Buscando ativos…</p>
  if (loaded.error) return <p role="alert">{loaded.error.message}</p>

  const row = (n: Node, depth: number) => {
    const a = n.asset
    const held = ok(a) ? heldBy?.get(a.id) : undefined
    const ticked = selected.includes(a.id)
    const can = ok(a) && (!held || ticked)
    const has = n.children.length > 0
    const opened = has && isOpen(n)
    return (
      <li key={a.id} role="treeitem" aria-expanded={has ? opened : undefined} aria-selected={selected.includes(a.id)}>
        <div className="flex min-h-11 items-center gap-1 py-1" style={{ paddingLeft: `${depth * 1.25}rem` }}>
          {has
            ? <Button type="button" variant="ghost" size="icon" className="size-11 shrink-0 md:size-8" aria-label={`${opened ? "Recolher" : "Expandir"} ${a.code}`} onClick={() => toggle(a.id)}>
                <ChevronRightIcon className={cn("transition-transform motion-fast", opened && "rotate-90")} />
              </Button>
            : nested && <span className="size-11 shrink-0 md:size-8" aria-hidden />}
          <label className={cn("flex min-w-0 flex-1 items-center gap-3 type-body", !can && "text-muted-foreground")}>
            <Checkbox checked={ticked} disabled={!can} onCheckedChange={(checked) => onToggle(a.id, checked === true)} aria-describedby={held || !can ? `${id}-why-${a.id}` : undefined} />
            <AssetIcon id={a.id} />
            <span className="min-w-0 break-words">{a.code} · {a.name}
              {held ? <span id={`${id}-why-${a.id}`} className="ml-2 inline-flex items-center gap-1 type-meta"><LockIcon className="size-3.5" aria-hidden />em {held.number}</span>
                : !can && <span id={`${id}-why-${a.id}`} className="ml-2 type-meta">{a.status !== "ativo" ? "inativo" : "tipo não aceito pelo modelo"}</span>}
            </span>
          </label>
        </div>
        {opened && <ul role="group">{n.children.map((c) => row(c, depth + 1))}</ul>}
      </li>
    )
  }

  // The chevron column only when some asset has parts: a flat list starts at the checkbox.
  const nested = forest.some((n) => n.children.length > 0)
  const typeNames = assetTypeIds.map((t) => label(state.assetTypes, t)).filter(Boolean)
  return (
    <>
      <div className="max-h-80 overflow-y-auto rounded-md border px-2 text-foreground">
        {forest.length
          ? <ul id={id} role="tree" aria-label="Ativos do local" aria-multiselectable className="flex flex-col">{forest.map((n) => row(n, 0))}</ul>
          : <p className="py-3 type-meta">Nenhum ativo disponível nesta busca.</p>}
      </div>
      {hidden > 0 && typeNames.length > 0 && (
        <FieldDescription>
          {hidden === 1 ? "1 ativo deste local não aparece" : `${hidden} ativos deste local não aparecem`}: o modelo aceita só {typeNames.join(", ")}
          {" "}(e só ativos ativos). Para incluir outros tipos, ajuste os tipos de ativo aceitos no modelo.
        </FieldDescription>
      )}
    </>
  )
}

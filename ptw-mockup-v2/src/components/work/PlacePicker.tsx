import { useCallback, useMemo, useState, type ReactNode } from "react"
import { ChevronRightIcon, CircleAlertIcon, CogIcon, LoaderCircleIcon, MapPinIcon, SearchIcon } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { RequiredMark } from "@/components/ui/required"
import { Input } from "@/components/ui/input"
import { useAssetSearch } from "@/data/hooks"
import { browseRows, choosable, NO_PLACES, placeOfAsset, placePath, PLACE_LOST, reachablePlaces, searchPlaces, type PlaceCounts, type PlaceRow } from "@/core/locationPicker"
import { cn } from "@/lib/utils"
import { useRegistry } from "@/registry/store"
import type { Asset } from "@/registry/types"
import { TONE_BLOCK } from "../shell/Status"
import { LocationIcon } from "../shell/TypeIcon"

export interface Places { counts: PlaceCounts; loading: boolean; error: { message: string } | null }

const ROW = "flex min-h-11 w-full items-center gap-3 border-b px-3 py-2 text-left last:border-b-0 hover:bg-surface-canvas focus-ring md:min-h-9"

/**
 * The PT's place: a search on top and, with no search, the Planta > Área tree (as in Gestão de Ativos) with
 * "N equip." on each row. Only places with active assets the
 * model accepts are offered (SPEC 017). Picking an asset in the search chooses its place and ticks the asset.
 */
export function PlacePicker({ id, value, onChange, onPickAsset, locationTypeIds, assetTypeIds, places, disabled, invalid, describedBy }: {
  id: string; value: string; onChange: (locationId: string) => void; onPickAsset: (asset: Asset, locationId: string) => void
  locationTypeIds: readonly string[]; assetTypeIds: readonly string[]; places: Places; disabled?: boolean
  /** The place has a problem (said under it, in the element `describedBy` names). */ invalid?: boolean; describedBy?: string
}) {
  const { state } = useRegistry()
  const { locations, locationTypes } = state
  const { counts } = places
  const [query, setQuery] = useState("")
  const reach = useMemo(() => reachablePlaces(locations, locationTypes, locationTypeIds, counts), [locations, locationTypes, locationTypeIds, counts])
  const skip = useCallback((a: Asset) => a.status !== "ativo" || (assetTypeIds.length > 0 && !assetTypeIds.includes(a.typeId)) || !placeOfAsset(a, locations, locationTypes, locationTypeIds, counts), [assetTypeIds, locations, locationTypes, locationTypeIds, counts])
  const searching = query.trim().length > 0
  const assetHits = useAssetSearch(searching ? query : "", 6, skip)
  const found = useMemo(() => searchPlaces(locations, locationTypes, locationTypeIds, counts, query), [locations, locationTypes, locationTypeIds, counts, query])
  const roots = useMemo(() => browseRows(locations, null, counts, reach), [locations, counts, reach])
  const chosen = value ? locations.find((l) => l.id === value) : undefined
  const lost = !!value && !places.loading && !(chosen && choosable(chosen, locationTypes, locationTypeIds, counts))
  const pick = (locationId: string) => { onChange(locationId); setQuery("") }
  // A single plant opens by itself (one click less); others start closed.
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => new Set(roots.length === 1 ? [roots[0].loc.id] : []))
  const flip = (lid: string) => setExpanded((e) => { const n = new Set(e); if (n.has(lid)) n.delete(lid); else n.add(lid); return n })
  const branch = (r: PlaceRow, depth: number): ReactNode => {
    const can = choosable(r.loc, locationTypes, locationTypeIds, counts)
    const isOpen = r.opens && expanded.has(r.loc.id)
    return (
      <li key={r.loc.id} role="treeitem" aria-expanded={r.opens ? isOpen : undefined} aria-selected={false}>
        <div className="flex min-h-11 items-center gap-1 pr-3 md:min-h-9" style={{ paddingLeft: `${0.25 + depth * 1.25}rem` }}>
          {r.opens
            ? <Button type="button" variant="ghost" size="icon" className="size-11 shrink-0 md:size-8" aria-label={`${isOpen ? "Recolher" : "Expandir"} ${r.loc.name}`} onClick={() => flip(r.loc.id)}>
                <ChevronRightIcon className={cn("transition-transform motion-fast", isOpen && "rotate-90")} />
              </Button>
            : <span className="size-11 shrink-0 md:size-8" aria-hidden />}
          <button type="button" className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-md px-2 text-left hover:bg-surface-canvas focus-ring md:min-h-9" onClick={() => (can ? pick(r.loc.id) : flip(r.loc.id))}>
            <LocationIcon id={r.loc.id} />
            <span className={cn("min-w-0 flex-1 break-words type-body", can && "font-medium")}>{r.loc.name}</span>
            <span className="shrink-0 type-meta tabular-nums">{r.count} equip.</span>
            {can && <span className="sr-only">, escolher</span>}
          </button>
        </div>
        {isOpen && <ul role="group">{browseRows(locations, r.loc.id, counts, reach).map((c) => branch(c, depth + 1))}</ul>}
      </li>
    )
  }

  if (value) return (
    <Field>
      <FieldLabel htmlFor={id}>Local<RequiredMark /></FieldLabel>
      <div id={id} className={cn("flex items-center gap-3 rounded-md border px-3 py-2", lost ? TONE_BLOCK.stop : "border-input bg-background")}>
        {lost ? <CircleAlertIcon aria-hidden className="size-5 shrink-0" /> : <MapPinIcon aria-hidden className="size-5 shrink-0 text-primary" />}
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="type-body font-medium break-words">{chosen ? chosen.name : "Local escolhido"}</span>
          <span className="type-meta break-words">{/* Where it is (its own name is the line above) and how many assets. */}{[chosen ? placePath(locations, chosen.id).split(" › ").slice(0, -1).join(" › ") : "", !lost && counts.get(value) ? `${counts.get(value)} equip.` : ""].filter(Boolean).join(" · ")}</span>
        </span>
        <Button type="button" variant="ghost" className="min-h-11 md:min-h-9" disabled={disabled} onClick={() => onChange("")}>Trocar</Button>
      </div>
      {lost && <Alert className={TONE_BLOCK.stop}><CircleAlertIcon /><AlertDescription>{PLACE_LOST}</AlertDescription></Alert>}
    </Field>
  )

  return (
    <Field data-invalid={invalid || undefined}>
      <FieldLabel htmlFor={id}>Local<RequiredMark /></FieldLabel>
      <div className="relative flex items-center">
        <SearchIcon aria-hidden className="pointer-events-none absolute left-3 size-4 text-muted-foreground" />
        <Input id={id} aria-invalid={invalid || undefined} aria-describedby={describedBy} value={query} onChange={(e) => setQuery(e.target.value)} disabled={disabled} autoComplete="off" placeholder="Buscar por local, planta, código ou ativo…" className="min-h-11 pl-9 md:min-h-9" />
      </div>
      {places.loading ? <p role="status" className="flex items-center gap-2 type-meta"><LoaderCircleIcon className="size-3.5 animate-spin" aria-hidden />Buscando locais…</p>
        : places.error ? <p role="alert" className="type-meta text-st-stop-fg">Não foi possível ler os locais: {places.error.message}</p>
        : searching ? (
          <div role="listbox" aria-label="Resultados da busca" className="overflow-hidden rounded-md border bg-card">
            {found.map((l) => (
              <button key={l.id} type="button" role="option" aria-selected={false} className={ROW} onClick={() => pick(l.id)}>
                <MapPinIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                <span className="flex min-w-0 flex-1 flex-col"><span className="type-body font-medium break-words">{l.name}</span><span className="type-meta break-words">{placePath(locations, l.id)}</span></span>
                <span className="type-meta shrink-0">{counts.get(l.id)} equip.</span>
              </button>
            ))}
            {assetHits.items.map((a) => {
              const where = placeOfAsset(a, locations, locationTypes, locationTypeIds, counts)!
              return (
                <button key={a.id} type="button" role="option" aria-selected={false} className={ROW} onClick={() => { onPickAsset(a, where.id); setQuery("") }}>
                  <CogIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                  <span className="flex min-w-0 flex-1 flex-col"><span className="type-body font-medium break-words">{a.code} · {a.name}</span><span className="type-meta break-words">{placePath(locations, where.id)}</span></span>
                </button>
              )
            })}
            {found.length === 0 && assetHits.items.length === 0 && <p role="status" className="px-3 py-3 type-meta">{assetHits.loading ? "Buscando…" : "Nenhum local ou ativo ativo aceito pelo modelo encontrado."}</p>}
          </div>
        ) : (
          // A tree, as in Gestão de Ativos: branches open in place (the whole picture stays in view, no going back
          // up to switch branch); a place that can be chosen is chosen with one click, a container only opens.
          <ul role="tree" aria-label="Locais" className="max-h-72 overflow-y-auto rounded-md border bg-card py-1">
            {roots.length ? roots.map((r) => branch(r, 0)) : <li role="status" className="px-3 py-3 type-meta">{NO_PLACES}</li>}
          </ul>
        )}
      <FieldDescription>Só aparecem locais com ativos ativos aceitos por este modelo.</FieldDescription>
    </Field>
  )
}

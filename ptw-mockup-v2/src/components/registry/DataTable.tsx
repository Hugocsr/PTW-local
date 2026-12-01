import { memo, useEffect, useId, useMemo, useState, type ReactNode } from "react"
import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon, ChevronLeftIcon, ChevronRightIcon, InboxIcon, SearchXIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/shell/EmptyState"
import { ListToolbar } from "@/components/shell/Page"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { TOGGLE_ON } from "./common"
import { useT } from "@/components/shell/i18n"
import { cn } from "@/lib/utils"
import type { RuleError } from "@/core/ptwErrors"
import type { ListView } from "@/data/port"

export interface Column<T> {
  id: string
  header: string
  cell: (row: T) => ReactNode
  /** Makes the header a sort button (rows in memory: how to compare). */
  sort?: (a: T, b: T) => number
  /**
   * Makes the header a sort button in a table the data layer pages (`PagedTable`): the column `id` is the
   * sort key of the query (the contract's) and the data layer does the ordering.
   */
  sortable?: boolean
  /** Shared by header and cells: width, alignment, responsive hiding (`hidden lg:table-cell`). */
  className?: string
  /** Só nas células, nunca no cabeçalho: peso, quebra, `tabular-nums`. Mantém o cabeçalho igual em toda tabela. */
  cellClassName?: string
  align?: "right"
}

/**
 * A one-of filter with a "Todos" option. Up to 4 choices (counting "Todos") it shows as segmented
 * buttons; with more it becomes a select (DESIGN.md).
 */
export interface SegmentFilter<T> {
  label: string
  options: { value: string; label: string }[]
  test: (row: T, value: string) => boolean
  /** Força o campo (Select) mesmo com poucas opções; o padrão é botões segmentados quando há ≤ 4 (com "Todos"). */
  variant?: "segmented" | "select"
}

/** A dropdown filter for longer option lists (company, type); sits in the same toolbar. */
export interface SelectFilter<T> {
  label: string
  /** Text of the "no filter" option, e.g. "Todas as empresas". */
  allLabel: string
  options: { value: string; label: string }[]
  test: (row: T, value: string) => boolean
}

/** The same filters in a table the data layer pages: no test, the query's filter name instead (`ListView.filters`). */
export type PagedSegmentFilter = Omit<SegmentFilter<never>, "test">
export type PagedSelectFilter = Omit<SelectFilter<never>, "test">

interface Props<T> {
  wrapPage?: (items: T[], children: ReactNode) => ReactNode
  rows: T[]
  columns: Column<T>[]
  rowKey: (row: T) => string
  /** Text the search box looks at. */
  searchText: (row: T) => string
  searchLabel: string
  filter?: SegmentFilter<T>
  selectFilter?: SelectFilter<T>
  defaultSort?: { id: string; dir: "asc" | "desc" }
  /** Segment selected on first render (a value of `filter.options`); default "Todos". */
  defaultSegment?: string
  onRowClick?: (row: T) => void
  /** Rótulo acessível do controle que abre a linha (a seta final), ex.: (t) => `Abrir ${t.name}`. */
  rowLabel?: (row: T) => string
  /** Mantém a barra de paginação visível mesmo quando tudo cabe em uma página. */
  alwaysPager?: boolean
  /** Key of the row whose detail is open beside the table (master–detail): the row is shaded. */
  selectedKey?: string | null
  /** Noun for the count, e.g. ["modelo", "modelos"]. */
  noun: [string, string]
  pageSizes?: number[]
  /** Mostra o seletor "Por página" no rodapé da tabela (padrão: sim). Variação por tela. */
  showPageSize?: boolean
  /** Mostra a contagem na barra (padrão: sim). Oculta, segue anunciada ao leitor de tela (sr-only). */
  showCount?: boolean
  empty?: ReactNode
  /**
   * Keeps search, filters, sort and page for this session under this key, so opening a row and coming
   * back restores the view the person built (Quadro, Minhas PTs). Without it, the table starts fresh.
   */
  stateKey?: string
}

const ALL = "all"
type Sort = { id: string; dir: "asc" | "desc" } | null
interface View { q: string; seg: string; pick: string; sort: Sort; size: number; page: number }
/** Session memory of tables with a `stateKey` (in memory, like the rest of the simulation). */
const remembered = new Map<string, View>()

/**
 * The lowercased search text of each row, kept per `searchText` function and row object: typing in a
 * table of 100 000 rows then only compares strings. Pass a stable `searchText` (useCallback) and stable
 * row objects to benefit; anything else just computes again.
 */
const haystacks = new WeakMap<object, WeakMap<object, string>>()
function haystack<T>(fn: (row: T) => string, row: T): string {
  if (typeof row !== "object" || row === null) return fn(row).toLocaleLowerCase("pt-BR")
  let m = haystacks.get(fn)
  if (!m) { m = new WeakMap(); haystacks.set(fn, m) }
  let v = m.get(row)
  if (v === undefined) { v = fn(row).toLocaleLowerCase("pt-BR"); m.set(row, v) }
  return v
}

/* ---------- the view the person builds (search, filters, sort, page) ---------- */

interface ListOptions {
  stateKey?: string
  defaultSort?: { id: string; dir: "asc" | "desc" }
  defaultSegment?: string
  /** Sizes of the page selector (the first is the starting one). */
  pageSizes?: number[]
  /** Names the view's filters go by in `ListView.filters`: the segment filter's and the select filter's. */
  filterNames?: { segment?: string; select?: string }
  /** Wait this long after the last keystroke before the search goes into `view` (the server asks; 0 = at once). */
  debounceMs?: number
}

/** What a table's toolbar and header show and change; `view` is what the data layer is asked. */
export interface ListState {
  q: string
  setQ: (q: string) => void
  seg: string
  setSeg: (v: string) => void
  pick: string
  setPick: (v: string) => void
  sort: Sort
  toggleSort: (id: string) => void
  size: number
  setSize: (n: number) => void
  page: number
  setPage: (n: number) => void
  /** Something other than the starting view is chosen ("Limpar filtros" shows). */
  filtering: boolean
  reset: () => void
  /** The query: the search (after the wait), the filters by name, the sort key (a column `id`), the page. */
  view: ListView
}

/**
 * The state of a table (also the one the screens give to `PagedTable` and to the query hooks of
 * `src/data/hooks.ts`). A change of search, filter, sort or page size goes back to the first page.
 */
export function useListState({ stateKey, defaultSort, defaultSegment, pageSizes = [10, 25, 50], filterNames, debounceMs = 0 }: ListOptions = {}): ListState {
  const saved = stateKey ? remembered.get(stateKey) : undefined
  const [q, setQState] = useState(saved?.q ?? "")
  const [seg, setSegState] = useState(saved?.seg ?? defaultSegment ?? ALL)
  const [pick, setPickState] = useState(saved?.pick ?? ALL)
  const [sort, setSort] = useState<Sort>(saved ? saved.sort : defaultSort ?? null)
  const [size, setSizeState] = useState(saved?.size ?? pageSizes[0])
  const [page, setPage] = useState(saved?.page ?? 0)
  useEffect(() => { if (stateKey) remembered.set(stateKey, { q, seg, pick, sort, size, page }) }, [stateKey, q, seg, pick, sort, size, page])

  // The search goes into the view after a pause when the server answers it.
  const [waited, setWaited] = useState(q)
  useEffect(() => {
    if (debounceMs <= 0) return
    const t = setTimeout(() => setWaited(q), debounceMs)
    return () => clearTimeout(t)
  }, [q, debounceMs])
  const asked = debounceMs > 0 ? waited : q

  const start = defaultSegment ?? ALL
  const segName = filterNames?.segment, selName = filterNames?.select
  const view = useMemo<ListView>(() => {
    const filters: Record<string, string> = {}
    if (segName && seg !== ALL) filters[segName] = seg
    if (selName && pick !== ALL) filters[selName] = pick
    return { q: asked, filters, sort, page, pageSize: size }
  }, [asked, seg, pick, sort, page, size, segName, selName])

  return {
    q, seg, pick, sort, size, page, view,
    setQ: (v) => { setQState(v); setPage(0) },
    setSeg: (v) => { setSegState(v); setPage(0) },
    setPick: (v) => { setPickState(v); setPage(0) },
    setSize: (n) => { setSizeState(n); setPage(0) },
    setPage,
    toggleSort: (id) => {
      setPage(0)
      setSort((s) => (!s || s.id !== id ? { id, dir: "asc" } : s.dir === "asc" ? { id, dir: "desc" } : null))
    },
    // The starting view itself (Quadro opens on "Em andamento") is not a filter the person set.
    filtering: q.trim() !== "" || seg !== start || pick !== ALL,
    // Back to the table's starting view; if that view is what hides everything, to "Todos".
    reset: () => { setQState(""); setWaited(""); setSegState(q.trim() === "" && pick === ALL ? ALL : start); setPickState(ALL); setPage(0) },
  }
}

/* ---------- the table itself ---------- */

interface FrameProps<T> {
  list: ListState
  columns: Column<T>[]
  rowKey: (row: T) => string
  searchLabel: string
  filter?: PagedSegmentFilter
  selectFilter?: PagedSelectFilter
  onRowClick?: (row: T) => void
  rowLabel?: (row: T) => string
  alwaysPager?: boolean
  selectedKey?: string | null
  noun: [string, string]
  pageSizes: number[]
  showPageSize?: boolean
  showCount?: boolean
  /** The rows of the current page, and the numbers around them. */
  items: T[]
  total: number
  all: number
  page: number
  /** The answer shown is not yet the one asked for (a server read is on its way). */
  loading?: boolean
}

/**
 * Um filtro com rótulo visível acima do controle (a dimensão: "Situação", "Empresa"), para "Todos" nunca
 * ficar solto. Regras do Design System: rótulo em caixa normal (nunca caixa alta), menor que o texto do
 * campo (12px vs 14px), discreto; 8px (`gap-2`) até o controle.
 */
const FILTER_LABEL = "text-xs leading-none font-medium text-muted-foreground"
function FilterField({ label, htmlFor, children }: { label: string; htmlFor?: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      {htmlFor ? <label htmlFor={htmlFor} className={FILTER_LABEL}>{label}</label> : <span className={FILTER_LABEL}>{label}</span>}
      {children}
    </div>
  )
}

function TableFrame<T>({ list, columns, rowKey, searchLabel, filter, selectFilter, onRowClick, rowLabel, alwaysPager, selectedKey, noun, pageSizes, showPageSize = true, showCount = true, items, total, all, page: cur, loading }: FrameProps<T>) {
  const { t } = useT()
  const { q, seg, pick, sort, size } = list
  const segId = useId(), selId = useId()
  const pages = Math.max(1, Math.ceil(total / size))
  const from = total === 0 ? 0 : cur * size + 1
  const to = Math.min(total, cur * size + items.length)
  const segmented = !!filter && (filter.variant ?? (filter.options.length + 1 <= 4 ? "segmented" : "select")) === "segmented"

  return (
    <ListToolbar
      search={{ value: q, onChange: list.setQ, label: searchLabel }}
      filtering={list.filtering}
      onClear={list.reset}
      count={{ shown: total, total: all, noun }}
      showCount={showCount}
      filters={(selectFilter || filter) && <>
        {selectFilter && (
          <FilterField label={selectFilter.label} htmlFor={selId}>
            <Select value={pick} onValueChange={list.setPick}>
              <SelectTrigger id={selId} className="min-h-11 w-full md:min-h-9 @3xl:w-56"><SelectValue /></SelectTrigger>
              <SelectContent><SelectGroup>
                <SelectItem value={ALL}>{selectFilter.allLabel}</SelectItem>
                {selectFilter.options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
              </SelectGroup></SelectContent>
            </Select>
          </FilterField>
        )}
        {filter && segmented && (
          <FilterField label={filter.label}>
            <ToggleGroup type="single" variant="outline" value={seg} aria-label={filter.label} className="flex-wrap justify-start"
              onValueChange={(v) => { if (v) list.setSeg(v) }}>
              <ToggleGroupItem value={ALL} className={cn("min-h-11 md:min-h-9", TOGGLE_ON)}>{t("common.all")}</ToggleGroupItem>
              {filter.options.map((o) => <ToggleGroupItem key={o.value} value={o.value} className={cn("min-h-11 md:min-h-9", TOGGLE_ON)}>{o.label}</ToggleGroupItem>)}
            </ToggleGroup>
          </FilterField>
        )}
        {filter && !segmented && (
          <FilterField label={filter.label} htmlFor={segId}>
            <Select value={seg} onValueChange={list.setSeg}>
              <SelectTrigger id={segId} className="min-h-11 w-full md:min-h-9 @3xl:w-56"><SelectValue /></SelectTrigger>
              <SelectContent><SelectGroup>
                <SelectItem value={ALL}>{t("common.all")}</SelectItem>
                {filter.options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
              </SelectGroup></SelectContent>
            </Select>
          </FilterField>
        )}
      </>}
    >
      {/* "Carregando": the last page stays, dimmed, until the next one arrives (DESIGN.md). */}
      <div aria-busy={loading || undefined} className={cn("app-table min-w-0 transition-opacity", loading && "opacity-60")}>
      <Table>
        <TableHeader>
          <TableRow>
            {columns.map((c) => {
              const active = sort?.id === c.id ? sort.dir : null
              const sortable = !!(c.sort || c.sortable)
              const Icon = active === "asc" ? ArrowUpIcon : active === "desc" ? ArrowDownIcon : ArrowUpDownIcon
              return (
                <TableHead key={c.id} className={cn(c.className, c.align === "right" && "text-right")}
                  aria-sort={active === "asc" ? "ascending" : active === "desc" ? "descending" : sortable ? "none" : undefined}>
                  {sortable ? (
                    <button type="button" onClick={() => list.toggleSort(c.id)} className="-mx-1 inline-flex items-center gap-1 rounded px-1 py-0.5 uppercase hover:bg-accent focus-visible:outline-2 max-md:min-h-11">
                      {c.header}<Icon className={cn("size-3.5", !active && "text-muted-foreground/60")} aria-hidden />
                    </button>
                  ) : c.header}
                </TableHead>
              )
            })}
            {onRowClick && <TableHead className="w-0"><span className="sr-only">{t("common.open")}</span></TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.length === 0 ? (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={columns.length + (onRowClick ? 1 : 0)} className="h-48 whitespace-normal">
                {loading
                  ? <span className="type-body text-muted-foreground">{t("common.loading")}</span>
                  : <EmptyState icon={SearchXIcon} title={t("table.noResults")}
                      description={t("table.noResultsSub")}
                      action={list.filtering ? <Button variant="outline" className="h-11 w-fit bg-surface-row md:h-9" onClick={list.reset}>{t("toolbar.clearFilters")}</Button> : undefined} />}
              </TableCell>
            </TableRow>
          ) : items.map((r) => (
            <TableRow key={rowKey(r)} data-state={selectedKey != null && rowKey(r) === selectedKey ? "selected" : undefined} className={onRowClick ? "group cursor-pointer" : undefined} onClick={onRowClick ? () => onRowClick(r) : undefined}>
              {columns.map((c) => <TableCell key={c.id} className={cn(c.className, c.cellClassName, c.align === "right" && "text-right tabular-nums")}>{c.cell(r)}</TableCell>)}
              {onRowClick && (
                <TableCell className="w-0 pl-0 text-right">
                  {/* Botão real (acessível por teclado), mas acende no hover da LINHA inteira (group-hover), não só sobre o ícone. */}
                  <Button variant="ghost" size="icon" className="size-11 text-muted-foreground transition-colors group-hover:bg-accent group-hover:text-foreground md:size-9" aria-label={rowLabel?.(r) ?? t("common.open")} onClick={(e) => { e.stopPropagation(); onRowClick(r) }}>
                    <ChevronRightIcon aria-hidden />
                  </Button>
                </TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      </div>

      {(alwaysPager || total > pageSizes[0]) && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="type-meta tabular-nums">{from}–{to} {t("common.of")} {total}</span>
          <div className="ml-auto flex items-center gap-2">
            {showPageSize && <>
              <span className="type-meta hidden sm:inline">{t("table.perPage")}</span>
              <Select value={String(size)} onValueChange={(v) => list.setSize(Number(v))}>
                <SelectTrigger className="min-h-11 w-20 md:min-h-9" aria-label={t("table.itemsPerPage")}><SelectValue /></SelectTrigger>
                <SelectContent><SelectGroup>{pageSizes.map((n) => <SelectItem key={n} value={String(n)}>{n}</SelectItem>)}</SelectGroup></SelectContent>
              </Select>
            </>}
            <Button variant="outline" size="icon" className="size-11 md:size-9" aria-label={t("table.prevPage")} disabled={cur === 0} onClick={() => list.setPage(cur - 1)}><ChevronLeftIcon /></Button>
            <span className="type-meta tabular-nums" aria-live="polite">{cur + 1} / {pages}</span>
            <Button variant="outline" size="icon" className="size-11 md:size-9" aria-label={t("table.nextPage")} disabled={cur >= pages - 1} onClick={() => list.setPage(cur + 1)}><ChevronRightIcon /></Button>
          </div>
        </div>
      )}
    </ListToolbar>
  )
}

/**
 * Data table: the list toolbar (DESIGN.md: search · filters · "N de M" on the right), sortable columns and
 * pagination. Page resets on any filter or sort change, the count is announced to screen readers, and
 * "Limpar filtros" appears only while something is filtered.
 */
function DataTableImpl<T>({ rows, columns, rowKey, searchText, searchLabel, filter, selectFilter, defaultSort, defaultSegment, onRowClick, rowLabel, alwaysPager, selectedKey, noun, pageSizes = [10, 25, 50], showPageSize, showCount, empty, stateKey, wrapPage }: Props<T>) {
  const { t } = useT()
  const list = useListState({ stateKey, defaultSort, defaultSegment, pageSizes })
  const { q, seg, pick, sort, size, page } = list

  const filtered = useMemo(() => {
    const needle = q.trim().toLocaleLowerCase("pt-BR")
    // The cheap filters first, so the text search reads only what they let through.
    let out = rows
    if (filter && seg !== ALL) out = out.filter((r) => filter.test(r, seg))
    if (selectFilter && pick !== ALL) out = out.filter((r) => selectFilter.test(r, pick))
    if (needle) out = out.filter((r) => haystack(searchText, r).includes(needle))
    const col = sort && columns.find((c) => c.id === sort.id)
    if (col?.sort && sort) out = [...out].sort((a, b) => (sort.dir === "asc" ? 1 : -1) * col.sort!(a, b))
    return out
  }, [rows, q, seg, pick, sort, filter, selectFilter, columns, searchText])

  const pages = Math.max(1, Math.ceil(filtered.length / size))
  const cur = Math.min(page, pages - 1)
  const items = filtered.slice(cur * size, cur * size + size)

  if (rows.length === 0) return <>{empty ?? <EmptyState icon={InboxIcon} title={t("table.emptyYet")} />}</>

  const table = <TableFrame list={list} columns={columns} rowKey={rowKey} searchLabel={searchLabel} filter={filter} selectFilter={selectFilter} onRowClick={onRowClick} rowLabel={rowLabel} alwaysPager={alwaysPager} selectedKey={selectedKey}
    noun={noun} pageSizes={pageSizes} showPageSize={showPageSize} showCount={showCount} items={items} total={filtered.length} all={rows.length} page={cur} />
  return wrapPage ? wrapPage(items, table) : table
}

/**
 * Memoized: with stable props (module constants, `useMemo`/`useCallback` in the screen) the table does
 * not render again when only the clock ticks.
 */
export const DataTable = memo(DataTableImpl) as typeof DataTableImpl

/* ---------- the table the data layer pages ---------- */

interface PagedProps<T> extends Omit<FrameProps<T>, "items" | "total" | "all" | "page" | "pageSizes"> {
  /** The page the query hook gave for `list.view`. */
  data: { items: T[]; total: number; all: number; page: number; loading: boolean; error: RuleError | null }
  pageSizes?: number[]
  empty?: ReactNode
}

/**
 * The same table, with the rows of one page from `src/data/hooks.ts` (`usePermitBoard`, `useAssetPage`):
 * in memory it looks exactly like `DataTable`; with the server, a change of search, filter, sort or page is
 * one call, the last page stays dimmed ("carregando") until the next arrives, and the whole list is never read.
 * The screen owns the state (`useListState`) so its header can show `data.all`.
 */
function PagedTableImpl<T>({ data, pageSizes = [10, 25, 50], empty, ...frame }: PagedProps<T>) {
  const { t } = useT()
  if (data.all === 0 && !data.loading && !data.error && !frame.list.filtering) return <>{empty ?? <EmptyState icon={InboxIcon} title={t("table.emptyYet")} />}</>
  return (
    <>
      {data.error && data.items.length === 0 && <p role="alert" className="type-body text-destructive">{t("table.loadError", { msg: data.error.message })}</p>}
      <TableFrame {...frame} pageSizes={pageSizes} items={data.items} total={data.total} all={data.all} page={data.page} loading={data.loading} />
    </>
  )
}
export const PagedTable = memo(PagedTableImpl) as typeof PagedTableImpl

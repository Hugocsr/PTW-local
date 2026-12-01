/**
 * The paged reads (A18): `GET /permits`, `/assets`, `/audit/events`, `/audit/facets`. A change of page,
 * search, filter or order is one call; the full list is never read.
 */
import type { AuditEvent } from "@/core/audit"
import type { BoardRow } from "@/core/board"
import { byId } from "@/core/indexes"
import { instant, nextDayStart } from "@/core/time"
import type { Asset } from "@/registry/types"
import type { AuditFacets, AuditPage, AuditQuery, EquipmentHold, ListView, Page, QueryPort } from "../port"
import { addAssets, type Page as Wire, type Shared } from "./state"
import type { Permit } from "@/permit/types"
import type { RuleError } from "@/core/ptwErrors"
import { readCache } from "./readCache"

interface WireBoardRow { permit: Omit<Permit, "answers" | "answerMeta">; next: string; mine: boolean; answers?: Permit["answers"]; statusIds?: string[] }

const sortOf = (v: ListView) => (v.sort ? `${v.sort.dir === "desc" ? "-" : ""}${v.sort.id}` : undefined)
const isDay = (x: string) => /^\d{4}-\d{2}-\d{2}$/.test(x)

/** Reads fail with the refusal itself (the query hooks show it). */
async function must<T>(p: Promise<{ ok: true; data: T } | { ok: false; error: RuleError }>): Promise<T> {
  const r = await p
  if (!r.ok) throw r.error
  return r.data
}

export function createQueries(s: Shared): QueryPort {
  const { http } = s
  const assetTotals = readCache<number>()
  const localCounts = readCache<{ locationId: string; count: number }[]>()
  const withAssets = readCache<{ locationId: string; count: number }[]>()
  let identity = ""
  s.session.subscribe(() => {
    const session = s.session.get(), next = `${session.status}:${session.personId}`
    if (identity !== next) { identity = next; assetTotals.clear(); localCounts.clear(); withAssets.clear() }
  })
  const generation = () => `${s.registry.get().units[0]?.id}:${s.session.get().status}:${s.session.get().personId}:${s.changed.get()}:${s.changes.assets.get()}`
  // The header counts (rows with no filter) are asked once per change of the data.
  let counts: { at: string; permits?: number; assets?: number } = { at: "" }
  const totals = () => { const at = `${s.changed.get()}:${s.changes.permits.get()}`; if (counts.at !== at) counts = { at } ; return counts }

  return {
    changed: s.changed,
    changes: s.changes,
    locationAssetCounts(ids) {
      const ordered = [...new Set(ids)].sort()
      if (!ordered.length) return Promise.resolve([])
      return localCounts(generation(), ordered.join(","), async () => {
        const r = await must(http.request<{ items: { locationId: string; count: number }[] }>({ method: "GET", path: "/locations/asset-counts", query: { locationIds: ordered } }))
        return r.items
      })
    },

    locationsWithAssets(typeIds) {
      const ordered = [...new Set(typeIds)].sort()
      return withAssets(generation(), ordered.join(","), async () => {
        const r = await must(http.request<{ items: { locationId: string; count: number }[] }>({ method: "GET", path: "/locations/with-assets", query: ordered.length ? { assetTypeIds: ordered } : {} }))
        return r.items
      })
    },

    async equipmentHolds(assetIds): Promise<EquipmentHold[]> {
      if (!assetIds.length) return []
      return must(http.request<EquipmentHold[]>({ method: "GET", path: "/equipment-holds", query: { assetId: assetIds } }))
    },

    async permitHistory(permitId) {
      const r = await must(http.request<{ items: AuditEvent[]; nextBefore: number | null; total: number; accesses?: number }>({ method: "GET", path: `/permits/${permitId}/history`, query: { limit: 500 } }))
      const seen = new Map(s.audit.get().map((e) => [e.seq, e]))
      for (const e of r.items) seen.set(e.seq, e)
      s.audit.set([...seen.values()].sort((x, y) => x.seq - y.seq))
      return { items: r.items, nextBefore: r.nextBefore, matched: r.total, accesses: r.accesses }
    },

    async permitBoard(view): Promise<Page<BoardRow>> {
      const f = view.filters ?? {}
      const q = { q: view.q.trim() || undefined, segment: f.segment && f.segment !== "all" ? f.segment : undefined, statusId: f.status && f.status !== "all" ? [f.status] : undefined, sort: sortOf(view), page: view.page, pageSize: view.pageSize, answers: view.answers || undefined }
      const c = totals()
      const [page, all] = await Promise.all([
        must(http.request<Wire<WireBoardRow>>({ method: "GET", path: "/permits", query: q })),
        c.permits !== undefined ? Promise.resolve(c.permits) : must(http.request<{ total: number }>({ method: "GET", path: "/permits/counts" })).then((x) => (c.permits = x.total)),
      ])
      const ids = [...new Set(page.items.flatMap((row) => row.permit.assetIds))].filter((id) => !s.assets.has(id))
      for (let start = 0; start < ids.length; start += 200) {
        const found = await must(http.request<Wire<Asset>>({ method: "GET", path: "/assets", query: { id: ids.slice(start, start + 200), pageSize: 200 } }))
        addAssets(s, found.items)
      }
      const { templates, statusTypes } = s.registry.get()
      const items: BoardRow[] = []
      for (const row of page.items) {
        const tpl = byId(templates, row.permit.templateId)
        const ver = tpl?.versions.find((v) => v.id === row.permit.versionId)
        // SPEC 025: the server's Status da PT ids (same rule as core/businessStatus), named from the catalog.
        const named = (row.statusIds ?? []).map((id) => byId(statusTypes, id)).filter((t): t is NonNullable<typeof t> => !!t)
        const status = named.length ? { items: named, last: row.permit.state === "cancelada" || row.permit.state === "expirada" } : null
        if (tpl && ver) items.push({ p: { ...row.permit, answers: row.answers ?? {}, answerMeta: {} }, tpl, ver, next: row.next, mine: row.mine, status })
      }
      return { items, total: page.total, all, page: page.page, pageSize: page.pageSize }
    },

    async assets(view): Promise<Page<Asset>> {
      const f = view.filters ?? {}
      const q = { q: view.q.trim() || undefined, typeId: f.typeId && f.typeId !== "all" ? f.typeId : undefined, locationId: f.locationId && f.locationId !== "all" ? f.locationId : undefined, sort: sortOf(view), page: view.page, pageSize: view.pageSize }
      const [page, all] = await Promise.all([
        must(http.request<Wire<Asset>>({ method: "GET", path: "/assets", query: q })),
        assetTotals(generation(), "all", async () => (await must(http.request<Wire<Asset>>({ method: "GET", path: "/assets", query: { page: 0, pageSize: 1 } }))).total),
      ])
      addAssets(s, page.items)
      return { items: page.items, total: page.total, all, page: page.page, pageSize: page.pageSize }
    },

    async auditEvents(a: AuditQuery): Promise<AuditPage> {
      const tz = s.tz()
      const q = {
        group: a.groups, area: a.area, actorId: a.actorId === undefined ? undefined : a.actorId === null ? "sistema" : a.actorId,
        permitId: a.permitId, assetId: a.assetId,
        // A day is the unit's whole day: from its start, to the start of the next (exclusive).
        from: a.from ? (isDay(a.from) ? instant(a.from, tz) : a.from) : undefined,
        to: a.to ? (isDay(a.to) ? nextDayStart(a.to, tz) : a.to) : undefined,
        q: a.q?.trim() || undefined, before: a.before, limit: a.limit,
      }
      const r = await must(http.request<{ items: AuditEvent[]; nextBefore: number | null; total: number }>({ method: "GET", path: "/audit/events", query: q }))
      // The cell is the part of the chain read so far, oldest first.
      const seen = new Map(s.audit.get().map((e) => [e.seq, e]))
      for (const e of r.items) seen.set(e.seq, e)
      s.audit.set([...seen.values()].sort((x, y) => x.seq - y.seq))
      return { items: r.items, nextBefore: r.nextBefore, matched: r.total }
    },

    async auditFacets(): Promise<AuditFacets> {
      const r = await must(http.request<{ actors: { id: string }[]; areas: string[]; total: number }>({ method: "GET", path: "/audit/facets" }))
      return { actorIds: r.actors.map((x) => x.id), areas: r.areas, total: r.total }
    },
  }
}

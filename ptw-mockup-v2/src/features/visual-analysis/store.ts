/**
 * Estado das análises de uma PT, fora do React (`useSyncExternalStore`): um só pedido de lista por PT,
 * com consulta a cada 3 s enquanto houver análise pendente. O estado vem do servidor, então sobrevive a
 * recarregar a página e a trocar de aparelho.
 */
import { useEffect, useMemo, useSyncExternalStore } from "react"
import type { VisualClient } from "./client"
import type { Analysis, Catalog } from "./types"

const POLL_MS = 3000

export interface Snapshot { list: Analysis[]; loaded: boolean; error: string | null }
const EMPTY: Snapshot = { list: [], loaded: false, error: null }

export class PermitAnalyses {
  private snap: Snapshot = EMPTY
  private listeners = new Set<() => void>()
  private timer: ReturnType<typeof setTimeout> | null = null
  private refs = 0
  private busy = false
  private readonly client: VisualClient
  readonly permitId: string
  private readonly pollMs: number
  constructor(client: VisualClient, permitId: string, pollMs = POLL_MS) { this.client = client; this.permitId = permitId; this.pollMs = pollMs }

  subscribe = (fn: () => void): (() => void) => {
    this.listeners.add(fn)
    if (this.refs++ === 0) void this.refresh()
    return () => { this.listeners.delete(fn); if (--this.refs === 0 && this.timer) { clearTimeout(this.timer); this.timer = null } }
  }
  get = (): Snapshot => this.snap
  private set(s: Snapshot) { this.snap = s; this.listeners.forEach((f) => f()) }

  async refresh(): Promise<void> {
    if (this.busy) return
    this.busy = true
    try {
      const r = await this.client.list(this.permitId)
      this.set(r.ok ? { list: r.data, loaded: true, error: null } : { ...this.snap, loaded: true, error: r.message })
    } finally { this.busy = false }
    this.schedule()
  }
  private schedule() {
    if (this.timer) { clearTimeout(this.timer); this.timer = null }
    if (this.refs > 0 && this.snap.list.some((a) => a.status === "pendente")) this.timer = setTimeout(() => void this.refresh(), this.pollMs)
  }
  /** Põe uma análise devolvida por uma ação (pedido, conferência) no lugar, sem esperar a consulta. */
  upsert(a: Analysis): void {
    const others = this.snap.list.filter((x) => x.id !== a.id && x.attachmentId !== a.attachmentId)
    this.set({ ...this.snap, list: [...others, a].sort((x, y) => x.requestedAt.localeCompare(y.requestedAt)) })
    this.schedule()
  }
}

const stores = new WeakMap<VisualClient, Map<string, PermitAnalyses>>()
export function storeFor(client: VisualClient, permitId: string): PermitAnalyses {
  let m = stores.get(client)
  if (!m) { m = new Map(); stores.set(client, m) }
  let s = m.get(permitId)
  if (!s) { s = new PermitAnalyses(client, permitId); m.set(permitId, s) }
  return s
}

const NONE: PermitAnalyses | null = null
export function useAnalyses(client: VisualClient, permitId: string | null) {
  const store = useMemo(() => (permitId ? storeFor(client, permitId) : NONE), [client, permitId])
  const subscribe = useMemo(() => store?.subscribe ?? (() => () => {}), [store])
  const get = useMemo(() => store?.get ?? (() => EMPTY), [store])
  const snap = useSyncExternalStore(subscribe, get, get)
  const byAttachment = useMemo(() => new Map(snap.list.map((a) => [a.attachmentId, a])), [snap.list])
  return { ...snap, byAttachment, store }
}

/** O catálogo do servidor, lido uma vez por cliente. */
const catalogs = new WeakMap<VisualClient, Promise<Catalog | null>>()
let cache = new WeakMap<VisualClient, Catalog | null>()
const listeners = new Set<() => void>()
export function loadCatalog(client: VisualClient, force = false): Promise<Catalog | null> {
  if (force) { catalogs.delete(client) }
  let p = catalogs.get(client)
  if (!p) {
    p = client.catalog().then((r) => { const c = r.ok ? r.data : null; cache.set(client, c); listeners.forEach((f) => f()); return c })
    catalogs.set(client, p)
  }
  return p
}
export function resetCatalogs(): void { cache = new WeakMap(); listeners.forEach((f) => f()) }
/** `undefined` = ainda não chegou; `null` = o servidor não respondeu. */
export function useCatalog(client: VisualClient): Catalog | null | undefined {
  useEffect(() => { void loadCatalog(client) }, [client])
  return useSyncExternalStore(
    (fn) => { listeners.add(fn); return () => { listeners.delete(fn) } },
    () => cache.get(client),
    () => undefined,
  )
}

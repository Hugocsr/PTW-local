/** SPEC 034: Minha área em páginas e consultas de fundo espaçadas com o fluxo de eventos aberto. */
import { afterEach, expect, it, vi } from "vitest"
import { exemplo } from "@/demo/exemplo"
import { createApiPort } from "./index"
import { MINE_PAGE } from "./permits"
import { baseRoutes, detailOf, fakeServer, type Port } from "./testkit"

afterEach(() => vi.useRealTimers())

it("Minha área: a primeira leitura pede a página 0; Carregar mais traz a próxima; depois só o que mudou", async () => {
  const all = exemplo.permits.permits.slice(0, 3).map((p) => detailOf(p))
  const srv = fakeServer(baseRoutes("Marina Costa", [], {
    "GET /permits/mine": (c) => {
      if (c.query.get("updatedSince")) return { body: { items: [], asOf: exemplo.start } }
      const page = Number(c.query.get("page") ?? 0)
      return { body: { items: [all[page]!], asOf: exemplo.start, total: all.length, nextPage: page + 1 < all.length ? page + 1 : null } }
    },
  }))
  const port = (await createApiPort({ fetch: srv.fetch, eventSource: undefined })) as Port & { permits: { loadMoreMine(): Promise<unknown> } }
  const first = srv.find("GET", /permits\/mine/)[0]!
  expect(first.query.get("pageSize")).toBe(String(MINE_PAGE))
  expect(first.query.get("page")).toBe("0")
  expect(port.permits.get().mine).toEqual({ loaded: 1, total: 3, more: true })
  await port.permits.loadMoreMine()
  await port.permits.loadMoreMine()
  expect(srv.find("GET", /permits\/mine/).map((c) => c.query.get("page"))).toEqual(["0", "1", "2"])
  expect(port.permits.get().mine).toEqual({ loaded: 3, total: 3, more: false })
  for (const d of all) expect(port.permits.get().permits.some((p) => p.id === d.permit.id)).toBe(true)
  await port.permits.loadMoreMine()
  expect(srv.find("GET", /permits\/mine/)).toHaveLength(3)
  await port.permits.loadMine()
  const delta = srv.find("GET", /permits\/mine/).at(-1)!
  expect(delta.query.get("updatedSince")).toBe(exemplo.start)
  expect(delta.query.get("pageSize")).toBeNull()
})

it("com o fluxo de eventos aberto, /status espaça; a queda do fluxo confere na hora; aviso de grupos relê /session", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval"] })
  const sources: FakeSource[] = []
  class FakeSource extends EventTarget {
    readyState = 0
    readonly url: string
    constructor(url: string) { super(); this.url = url; sources.push(this) }
    close() { this.readyState = 2 }
  }
  const srv = fakeServer(baseRoutes("Marina Costa", []))
  const port = (await createApiPort({ fetch: srv.fetch, eventSource: FakeSource as unknown as typeof EventSource, syncEvery: 3_600_000 })) as Port
  const stop = port.start()
  const statuses = () => srv.find("GET", /^\/status$/).length
  await vi.advanceTimersByTimeAsync(100)
  const source = sources.at(-1)!
  source.readyState = 1
  source.dispatchEvent(new Event("open"))
  await vi.advanceTimersByTimeAsync(6_000)
  const afterOpen = statuses()
  await vi.advanceTimersByTimeAsync(20_000)
  expect(statuses()).toBe(afterOpen)
  await vi.advanceTimersByTimeAsync(11_000)
  expect(statuses()).toBe(afterOpen + 1)
  source.readyState = 0
  source.dispatchEvent(new Event("error"))
  await vi.advanceTimersByTimeAsync(10)
  expect(statuses()).toBe(afterOpen + 2)
  await vi.advanceTimersByTimeAsync(5_100)
  expect(statuses()).toBe(afterOpen + 3)
  const sessions = srv.find("GET", /^\/session$/).length
  source.dispatchEvent(Object.assign(new Event("ptw"), { data: JSON.stringify({ domains: ["groups"] }) }))
  await vi.advanceTimersByTimeAsync(10)
  expect(srv.find("GET", /^\/session$/).length).toBe(sessions + 1)
  stop()
})

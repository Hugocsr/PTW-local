/**
 * Único caminho até o banco (A3). Nenhuma rota recebe a conexão: recebe a transação de `withCtx`,
 * que já começou por `ptw.set_context(...)`. Sem contexto o RLS não mostra nada e nada é auditado.
 *
 * O `Driver` é a parte trocável: `postgres` em produção, um driver falso nos testes sem banco.
 */
import { AsyncLocalStorage } from "node:async_hooks"
import postgres from "postgres"
import type { FastifyRequest } from "fastify"
import type { Config } from "./config.js"
import { isRetryable } from "./errors/dbError.js"
import { timedTransaction } from "./observability/performance.js"

/** A transação que as rotas usam: a `sql` marcada do `postgres` (``tx`select …` ``). */
export type Tx = postgres.TransactionSql

export type AuthMethod = "senha" | "ldap" | "pin" | "sessao" | "emergencia" | "servico" | "sistema"

/** Os argumentos de `ptw.set_context`. */
export interface Ctx {
  unitId: string
  personId: string | null
  roleId?: string | null
  auth: AuthMethod
  client?: string | null
  requestId?: string | null
  reason?: string | null
  undo?: boolean
  /** Permissões efetivas de quem age (ptw.grants): as travas do banco não deixam conceder o que não tem. */
  grants?: readonly string[] | null
}

export interface Driver {
  begin<T>(fn: (tx: Tx) => Promise<T>): Promise<T>
  /** LISTEN num canal; devolve como parar. */
  listen(channel: string, onNotify: (payload: string) => void): Promise<() => Promise<void>>
  end(): Promise<void>
}

export interface TxOptions {
  /** Tempo limite só desta transação (exportação, verificação da cadeia). */
  statementTimeoutMs?: number
  /** Repetições em `40001`, `40P01` e `PTW12` (padrão 2). */
  retries?: number
  /**
   * SPEC 034 §3.1: mantém a transação aberta para a requisição quando `fn` devolve um valor aceito.
   * A primeira `withContext` seguinte da mesma requisição a reaproveita (autenticação e dados numa transação só).
   */
  hold?: (value: unknown) => boolean
}

/**
 * Transação aberta pela autenticação, à espera da rota. Só a primeira `withContext` da requisição a usa;
 * se ninguém a pegar logo (`HOLD_MS`), ela é desfeita (a autenticação que deu certo não grava nada).
 */
interface HeldTx {
  tx: Tx
  claimed: boolean
  finish(commit: boolean): void
  /** Termina com o `commit` (ou o `rollback` pedido); rejeita se o `commit` falhar. */
  done: Promise<void>
  timer: ReturnType<typeof setTimeout> | null
}

/** O que a requisição guarda entre os ganchos e a rota (AsyncLocalStorage aberto no `onRequest`). */
export interface RequestScope { held: HeldTx | null }
export const requestScope = new AsyncLocalStorage<RequestScope>()

/** Quanto a transação da autenticação espera a rota antes de ser desfeita. */
const HOLD_MS = 250
const ROLLBACK = Symbol("rollback")

/** Desfaz a transação retida que ninguém pegou (fim da resposta, erro antes da rota, rota sem banco). */
export async function releaseHeld(scope: RequestScope | undefined): Promise<void> {
  const h = scope?.held
  if (!scope || !h) return
  scope.held = null
  if (h.timer) clearTimeout(h.timer)
  if (h.claimed) return
  h.claimed = true
  h.finish(false)
  await h.done.catch(() => undefined)
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
export const isUuid = (s: unknown): s is string => typeof s === "string" && UUID.test(s)

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

export class Db {
  constructor(private readonly driver: Driver) {}

  /**
   * Abre uma transação, chama `ptw.set_context` e só então entrega a transação a `fn`.
   * Erro em `fn` desfaz tudo. Corrida de serialização, impasse e `PTW12` repetem a transação inteira.
   */
  async withContext<T>(ctx: Ctx, fn: (tx: Tx) => Promise<T>, opts: TxOptions = {}): Promise<T> {
    const retries = opts.retries ?? 2
    for (let attempt = 0; ; attempt++) {
      try {
        const scope = requestScope.getStore()
        const held = scope?.held
        if (held && !held.claimed) {
          held.claimed = true
          scope.held = null
          if (held.timer) clearTimeout(held.timer)
          return await this.inHeld(held, ctx, fn, opts)
        }
        if (opts.hold && scope && !scope.held) return await this.openHeld(scope, ctx, fn, opts, opts.hold)
        return await timedTransaction(this.driver, (tx) => this.enter(tx, ctx, opts, fn))
      } catch (e) {
        if (attempt >= retries || !isRetryable(e)) throw e
        await sleep(15 * (attempt + 1) + Math.random() * 20)
      }
    }
  }

  /**
   * `set_context`, `ptw.grants` e o tempo limite numa instrução só, enviada junto com a primeira consulta de `fn`
   * (o `postgres` não espera a resposta para mandar a próxima). Se o contexto falhar, o erro dele é o que sobe.
   */
  private async enter<T>(tx: Tx, ctx: Ctx, opts: TxOptions, fn: (tx: Tx) => Promise<T>): Promise<T> {
    const grants = ctx.grants ? ctx.grants.join(",") : null
    const timeout = opts.statementTimeoutMs !== undefined ? String(Math.trunc(opts.statementTimeoutMs)) : null
    const q = tx`select ptw.set_context(${ctx.unitId}::uuid, ${ctx.personId}::uuid, ${ctx.roleId ?? null}::uuid, ${ctx.auth}::text,
            ${ctx.client ?? null}::text, ${ctx.requestId ?? null}::text, ${ctx.reason ?? null}::text, ${ctx.undo === true}::boolean),
          case when ${grants}::text is not null then set_config('ptw.grants', ${grants}::text, true) end,
          case when ${timeout}::text is not null then set_config('statement_timeout', ${timeout}::text, true) end`
    const send = (q as unknown as { execute?: () => unknown }).execute
    if (typeof send === "function") send.call(q)
    const ready = Promise.resolve(q).then(() => undefined)
    ready.catch(() => undefined)
    let out: T
    try {
      out = await fn(tx)
    } catch (e) {
      await ready
      throw e
    }
    await ready
    return out
  }

  /** Abre a transação e, se `keep(valor)`, a deixa aberta na requisição; senão confirma como sempre. */
  private async openHeld<T>(scope: RequestScope, ctx: Ctx, fn: (tx: Tx) => Promise<T>, opts: TxOptions, keep: (value: unknown) => boolean): Promise<T> {
    let finish!: (commit: boolean) => void
    const gate = new Promise<boolean>((r) => { finish = r })
    let opened!: (v: { value: T; tx: Tx }) => void
    const held = new Promise<{ value: T; tx: Tx }>((r) => { opened = r })
    const done = timedTransaction(this.driver, async (tx) => {
      const value = await this.enter(tx, ctx, opts, fn)
      if (!keep(value)) return { value }
      opened({ value, tx })
      if (!(await gate)) throw ROLLBACK
      return null
    }).catch((e: unknown) => {
      if (e === ROLLBACK) return null
      throw e
    })
    const first = await Promise.race([held.then((h) => ({ h })), done.then((r) => ({ r }))])
    if ("r" in first) return (first.r as { value: T }).value
    const settled = done.then(() => undefined)
    settled.catch(() => undefined)
    const h: HeldTx = { tx: first.h.tx, claimed: false, finish, done: settled, timer: null }
    h.timer = setTimeout(() => {
      if (scope.held === h) void releaseHeld(scope)
    }, HOLD_MS)
    h.timer.unref?.()
    scope.held = h
    return first.h.value
  }

  /** Usa a transação retida: contexto da rota, `fn` e `commit`; erro desfaz tudo (e a repetição abre outra). */
  private async inHeld<T>(h: HeldTx, ctx: Ctx, fn: (tx: Tx) => Promise<T>, opts: TxOptions): Promise<T> {
    let out: T
    try {
      out = await this.enter(h.tx, ctx, opts, fn)
    } catch (e) {
      h.finish(false)
      await h.done.catch(() => undefined)
      throw e
    }
    h.finish(true)
    await h.done
    return out
  }

  /**
   * Código da unidade → id. É a única instrução antes de um contexto (sem o id não há `set_context`,
   * e o RLS esconde `ptw.unit` de quem não tem contexto): por isso depende de `ptw.unit_by_code`.
   */
  async unitByCode(code: string): Promise<string | null> {
    const rows = await timedTransaction(this.driver, (tx) => tx<{ id: string | null }[]>`select ptw.unit_by_code(${code}::text) as id`)
    return rows[0]?.id ?? null
  }

  listen(channel: string, onNotify: (payload: string) => void): Promise<() => Promise<void>> {
    return this.driver.listen(channel, onNotify)
  }

  end(): Promise<void> {
    return this.driver.end()
  }
}

/** Opções de `withCtx` que só a rota conhece. */
export interface CtxOverrides extends TxOptions {
  /** Cargo com que a pessoa age (A4: só na assinatura). */
  roleId?: string | null
  /** Motivo do ato (do corpo); sem ele vale o `X-Ptw-Reason`. */
  reason?: string | null
}

/** O contexto de uma requisição: unidade e pessoa da sessão, aparelho, id da requisição, motivo, desfazer. */
export function ctxOf(req: FastifyRequest, over: CtxOverrides = {}): Ctx {
  const s = req.ptw
  if (s.unitId === null) throw new Error("withCtx antes de a unidade ser resolvida")
  const reason = over.reason !== undefined ? over.reason : s.reason
  return {
    unitId: s.unitId,
    personId: s.session?.personId ?? null,
    roleId: over.roleId ?? null,
    auth: s.session?.auth ?? "sessao",
    client: s.client,
    requestId: s.requestId,
    // set_context aceita até 500; motivo maior (exportação: até 1500) vai só no argumento da função.
    reason: reason !== null && reason !== undefined && reason.length <= 500 ? reason : null,
    undo: s.undo,
    grants: s.session?.grants ?? null,
  }
}

/** Todo acesso de rota ao banco: transação com o contexto da requisição. Vale para leitura também. */
export function withCtx<T>(req: FastifyRequest, fn: (tx: Tx) => Promise<T>, over: CtxOverrides = {}): Promise<T> {
  return req.server.ptw.db.withContext(ctxOf(req, over), fn, over)
}

/** O driver de produção: `postgres` como `ptw_api`, pool pequeno, datas (`date`) como texto `AAAA-MM-DD`. */
export function postgresDriver(config: Config["db"], onNotice?: (n: unknown) => void): Driver {
  const options = {
    host: config.host,
    port: config.port,
    database: config.database,
    username: config.user,
    password: config.password,
    max: config.max,
    ...(config.tls ? { ssl: { rejectUnauthorized: true, servername: config.host } } : {}),
    idle_timeout: config.idleSeconds ?? 60,
    prepare: config.prepare ?? true,
    connect_timeout: 5,
    onnotice: onNotice ?? (false as const),
    // O papel ptw_api tem search_path = ptw (db/init.sh), mas os gatilhos usam ltree, que mora em public.
    connection: { application_name: "ptw-api", search_path: "ptw, public" },
    types: {
      // O código manda jsonb como texto JSON (`${JSON.stringify(x)}::jsonb`): o texto passa como está.
      // Sem isto o `postgres` codifica de novo e o banco grava um texto dentro do jsonb.
      json: { to: 114, from: [114, 3802], serialize: (x: unknown) => (typeof x === "string" ? x : JSON.stringify(x)), parse: (x: string) => JSON.parse(x) as unknown },
      // `date` é dia civil no fuso da unidade: nunca vira Date (que mudaria o dia).
      date: { to: 1082, from: [1082], serialize: (x: string) => x, parse: (x: string) => x },
    },
  }
  const sql = postgres(options)
  const listeners = new Set<typeof sql>()
  return {
    begin: <T>(fn: (tx: Tx) => Promise<T>) => sql.begin((tx) => fn(tx as unknown as Tx)) as Promise<T>,
    listen: async (channel, onNotify) => {
      // Transaction pooling serves queries; LISTEN requires its own persistent session.
      const listener = config.listenPort === undefined ? sql : postgres({ ...options, port: config.listenPort, max: 1, prepare: false })
      if (listener !== sql) listeners.add(listener)
      const release = async (): Promise<void> => {
        if (listener !== sql && listeners.delete(listener)) await listener.end({ timeout: 5 })
      }
      try {
        const meta = await listener.listen(channel, onNotify)
        let active = true
        return async () => {
          if (!active) return
          active = false
          try { await meta.unlisten() } finally { await release() }
        }
      } catch (error) { await release(); throw error }
    },
    end: async () => { await Promise.all([sql, ...listeners].map((connection) => connection.end({ timeout: 5 }))) },
  }
}

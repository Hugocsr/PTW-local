/**
 * Drafts in memory (local demo and tests): the same shape the API writes, so a Nova PT can be followed from the
 * first field. Every write goes to the audit log (row events, as the database triggers do) and every refusal is
 * recorded as denied. The API keeps the full rules (SPEC 014, PTW10); here the server, the author and the state.
 */
import { deniedEvent, rowEvent, type AuditCtx, type AuditDraft, type Row, type RowLookups } from "@/core/audit"
import { teamIneligible } from "@/core/eligibility"
import { pathIds } from "@/core/permitView"
import { PTW_MESSAGE, type RuleError } from "@/core/ptwErrors"
import { uuidv7 } from "@/lib/id"
import { permitAssetRow, permitRow, permitTeamRow } from "@/permit/rows"
import type { Permit, PermitData } from "@/permit/types"
import type { RegistryState } from "@/registry/types"
import type { Box } from "../cell"
import type { Cell, PermitDraft, SessionState } from "../port"

interface Deps {
  session: Cell<SessionState>; permits: Box<PermitData>; registry: Cell<RegistryState>
  record: (d: AuditDraft[]) => void; ctx: () => AuditCtx; unit: string
}

const noServer = (): RuleError => ({ code: "sem_servidor", message: "O servidor não respondeu" })
const teamPairs = (p: Pick<Permit, "team">) => Object.entries(p.team).flatMap(([role, ids]) => ids.map((pid) => [role, pid] as const))

export function memoryDrafts({ session, permits, registry, record, ctx, unit }: Deps) {
  const look = (): RowLookups => ({
    permitRevision: (id) => permits.get().permits.find((x) => x.id === id)?.revision,
    assetCode: (id) => registry.get().assets.find((x) => x.id === id)?.code,
    personName: (id) => registry.get().people.find((x) => x.id === id)?.name,
  })
  /** Permit row plus the asset and team rows that changed (one event each, like the triggers). */
  const rowsOf = (before: Permit | undefined, after: Permit): AuditDraft[] => {
    const c = ctx(), l = look()
    const ev = (t: "permit" | "permit_asset" | "permit_team", b: Row | undefined, a: Row | undefined) => rowEvent(t, b, a, c, l)
    const oldA = new Set(before?.assetIds ?? []), newA = new Set(after.assetIds)
    const key = ([r, p]: readonly [string, string]) => `${r}|${p}`
    const oldT = new Map((before ? teamPairs(before) : []).map((x) => [key(x), x])), newT = new Map(teamPairs(after).map((x) => [key(x), x]))
    return [
      ev("permit", before && permitRow(before, unit), permitRow(after, unit)),
      ...after.assetIds.filter((a) => !oldA.has(a)).map((a) => ev("permit_asset", undefined, permitAssetRow(after, a, unit))),
      ...[...oldA].filter((a) => !newA.has(a)).map((a) => ev("permit_asset", permitAssetRow(after, a, unit), undefined)),
      ...[...newT].filter(([k]) => !oldT.has(k)).map(([, [r, p]]) => ev("permit_team", undefined, permitTeamRow(after, r, p, unit))),
      ...[...oldT].filter(([k]) => !newT.has(k)).map(([, [r, p]]) => ev("permit_team", permitTeamRow(after, r, p, unit), undefined)),
    ].filter((e): e is AuditDraft => !!e)
  }
  const refuse = (action: string, err: RuleError, p: Permit | undefined): RuleError => {
    record([deniedEvent(action, err, p ? { id: p.id, revision: p.revision } : null, ctx())])
    return err
  }
  const deny = (code: "PTW04" | "PTW05" | "PTW08" | "PTW15" | "PTW17", detail: string): RuleError => ({ code, message: `${PTW_MESSAGE[code]}: ${detail}` })
  // SPEC 015: the team is checked on create and update, as the API does (PTW08).
  const teamDenied = (team: Record<string, readonly string[]>, locationId: string, s: SessionState): RuleError | null => {
    const r = registry.get(), why = teamIneligible(team, r.people, locationId ? pathIds(r.locations, locationId) : null, s.today, s.now)
    return why ? deny("PTW08", why) : null
  }
  const put = (p: Permit) => permits.set({ ...permits.get(), permits: permits.get().permits.some((x) => x.id === p.id) ? permits.get().permits.map((x) => (x.id === p.id ? p : x)) : [...permits.get().permits, p] })

  return {
    async create(input: PermitDraft): Promise<Permit | RuleError> {
      const s = session.get()
      if (s.serverDown) return noServer()
      const ver = registry.get().templates.find((t) => t.id === input.templateId)?.versions.find((v) => input.versionId ? v.id === input.versionId : v.status === "ativa")
      if (!ver) return refuse("pt.criada", deny("PTW15", "o modelo não tem versão ativa"), undefined)
      const bad = teamDenied(input.team, input.locationId, s)
      if (bad) return refuse("pt.criada", bad, undefined)
      const p: Permit = {
        id: input.id ?? uuidv7(Date.parse(s.now)), number: null, templateId: input.templateId, versionId: ver.id, state: "rascunho", authorId: s.personId,
        locationId: input.locationId, assetIds: input.assetIds, team: input.team, windowStart: input.windowStart, windowEnd: input.windowEnd, scope: input.scope,
        answers: {}, answerMeta: {}, snapshotSha256: null, snapshotAt: null, revision: 1, note: null,
        holdReason: null, holdBy: null, holdAt: null, resumedReason: null, resumedBy: null, resumedAt: null, createdAt: s.now, updatedAt: s.now, rowVersion: 1,
      }
      put(p)
      record(rowsOf(undefined, p))
      return p
    },
    async updateDraft(id: string, input: Omit<PermitDraft, "id" | "templateId" | "versionId">): Promise<Permit | RuleError> {
      const s = session.get()
      const cur = permits.get().permits.find((p) => p.id === id)
      if (s.serverDown) return noServer()
      if (!cur || cur.authorId !== s.personId) return refuse("pt.alterada", deny("PTW17", "só o solicitante altera o rascunho"), cur)
      if (cur.state !== "rascunho" && cur.state !== "devolvida") return refuse("pt.alterada", deny("PTW04", "a PT já foi enviada"), cur)
      const bad = teamDenied(input.team, input.locationId, s)
      if (bad) return refuse("pt.alterada", bad, cur)
      const p: Permit = { ...cur, ...input, updatedAt: s.now, rowVersion: cur.rowVersion + 1 }
      put(p)
      record(rowsOf(cur, p))
      return p
    },
    async discard(id: string, reason: string): Promise<RuleError | null> {
      const s = session.get()
      const cur = permits.get().permits.find((p) => p.id === id)
      if (s.serverDown) return noServer()
      if (!cur || cur.authorId !== s.personId) return refuse("pt.estado", deny("PTW17", "só o solicitante exclui o rascunho"), cur)
      if (cur.state !== "rascunho") return refuse("pt.estado", deny("PTW05", "só um rascunho pode ser excluído"), cur)
      const p: Permit = { ...cur, state: "cancelada", note: reason, updatedAt: s.now, rowVersion: cur.rowVersion + 1 }
      put(p)
      record(rowsOf(cur, p))
      return null
    },
  }
}

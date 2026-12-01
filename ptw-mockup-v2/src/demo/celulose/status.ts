/**
 * Status da PT of the pulp mill (SPEC 025): the names this plant uses to follow a permit, and where
 * each one applies in its models. Real clients start with an empty catalog; this is only the sample.
 */
import type { Stage, StageBusinessStatus } from "@/registry/modelTypes"
import type { TypeDef } from "@/registry/types"
import { seedUuid } from "@/registry/seedIds"

const KEYS = ["preenchimento", "aprovacao", "bloqueio", "bloqueado", "emissao", "liberacao", "execucao", "aceiteArea", "areaRecebida", "desabilitado", "reabilitacao"] as const
type Key = (typeof KEYS)[number]
export const STATUS_ID = Object.fromEntries(KEYS.map((k, i) => [k, seedUuid(0x0a07, i + 1)])) as Record<Key, string>

export const celuloseStatusTypes: TypeDef[] = ([
  ["preenchimento", "Em preenchimento", "cinza"],
  ["aprovacao", "Aguardando aprovação", "ambar"],
  ["bloqueio", "Aguardando bloqueio", "violeta"],
  ["bloqueado", "Bloqueio executado", "indigo"],
  ["emissao", "Aguardando emissão", "ambar"],
  ["liberacao", "Liberação em campo", "ciano"],
  ["execucao", "Em execução", "azul"],
  ["aceiteArea", "Aguardando aceite da área", "rosa"],
  ["areaRecebida", "Área recebida", "terracota"],
  ["desabilitado", "Intertravamento desabilitado", "violeta"],
  ["reabilitacao", "Aguardando reabilitação", "rosa"],
] as const).map(([k, label, color]) => ({ id: STATUS_ID[k], label, color, active: true }))

const at = (k: Key, moment: StageBusinessStatus["moment"] = "chegada"): StageBusinessStatus => ({ typeId: STATUS_ID[k], moment })

/** The statuses of a stage, by its anchor or (free stages) by what it is. */
function statusesOf(st: Stage): StageBusinessStatus[] {
  switch (st.kind) {
    case "solicitacao": return [at("preenchimento")]
    case "emissao": return [at("emissao")]
    case "aceite_campo": return [at("liberacao")]
    case "entrega": return [at("execucao")]
    case "aceite_area": return [at("aceiteArea"), at("areaRecebida", "conclusao")]
  }
  const n = st.name.toLowerCase()
  if (n.includes("bloqueio")) return [at("bloqueio"), at("bloqueado", "conclusao")]
  if (n.includes("desabilita")) return [at("desabilitado", "conclusao")]
  if (n.includes("aprova") || n.includes("planejamento")) return [at("aprovacao")]
  return []
}

/** The stages with the plant's statuses (a stage that already has some keeps them). */
export const withDemoStatuses = (stages: Stage[]): Stage[] =>
  stages.map((st) => {
    if (st.statuses?.length) return st
    const statuses = statusesOf(st)
    return statuses.length ? { ...st, statuses } : st
  })

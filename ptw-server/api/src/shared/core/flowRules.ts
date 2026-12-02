// @ts-nocheck — cópia de ptw-mockup-v2/src/core/flowRules.ts; não edite (node scripts/sync-shared.mjs)
/**
 * SPEC 030: where a free stage (no kind) may sit in the Fluxo. The PT engine is positional (the
 * current stage is the first one with a required signature pending) and the state only changes on a
 * stage WITH kind, so a free stage just makes the PT wait for its signatures. Allowed:
 *   Solicitação → [free] → Emissão → [free, PT Emitida] → Aceite no campo → [free, PT Ativa] → Entrega → Aceite da área.
 * Not after the Entrega: once Entregue, the engine jumps to the Aceite da área and the stage would never be asked.
 *
 * Imports use the ".ts" extension so `node scripts/validar-modelo.ts` runs the package code directly.
 */
import type { Stage, StageKind } from "../registry/modelTypes.ts"

/** The mandatory stages after the Solicitação, in the product's order. */
export const ANCHOR_ORDER: readonly StageKind[] = ["emissao", "aceite_campo", "entrega", "aceite_area"]

/** The PT's state while a free stage at that gap is the current one. */
export type FreeStagePhase = "em_analise" | "emitida" | "ativa"

type K = Pick<Stage, "kind">

/**
 * Phase of the gap before position `i` (0 < i ≤ stages.length): decided by the last stage with kind
 * before it. `null` where a free stage is not allowed (before the Solicitação, after the Entrega).
 */
export function gapPhase(stages: readonly K[], i: number): FreeStagePhase | null {
  if (i <= 0 || i > stages.length) return null
  let last: StageKind | undefined
  for (let k = 0; k < i; k++) if (stages[k].kind) last = stages[k].kind
  if (last === "solicitacao") return "em_analise"
  if (last === "emissao") return "emitida"
  if (last === "aceite_campo") return "ativa"
  return null
}

/** May a new free stage go in before position `i`? */
export const canInsertStageAt = (stages: readonly K[], i: number): boolean => gapPhase(stages, i) !== null

/** Phase of an existing free stage (its gap), or null for a stage with kind. */
export function stagePhase(stages: readonly K[], i: number): FreeStagePhase | null {
  return stages[i]?.kind ? null : gapPhase(stages, i)
}

/** The order the product accepts, or the message why not (activation and package import). */
export function stageOrderProblem(stages: readonly (K & Pick<Stage, "name">)[]): string | null {
  if (stages.length > 0 && stages[0].kind !== "solicitacao") return "A Solicitação é sempre a primeira etapa"
  const anchors = stages.map((s) => s.kind).filter((k): k is StageKind => k !== undefined && k !== null && k !== "solicitacao")
  if (anchors.some((k, i) => i > 0 && ANCHOR_ORDER.indexOf(k) < ANCHOR_ORDER.indexOf(anchors[i - 1]))) {
    return "Etapas obrigatórias fora de ordem: Emissão, Aceite no campo, Entrega, Aceite da área"
  }
  for (let i = 1; i < stages.length; i++) {
    if (!stages[i].kind && gapPhase(stages, i) === null) return `Etapa livre “${stages[i].name}” depois da Entrega: o produto só aceita etapas livres antes da Entrega`
  }
  return null
}

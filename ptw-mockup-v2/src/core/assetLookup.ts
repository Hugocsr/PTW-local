import type { Asset, Location, TypeDef } from "@/registry/types"
import { choosable, placeOfAsset, placePath, type PlaceCounts } from "./locationPicker"
import { locationChain } from "./assetTree"

/**
 * SPEC 019: what a scanned tag means for the PT being written. `places` = where it can sit (more than one: ask which).
 * SPEC 028: a refusal says why (`reason`) and, whenever the asset was found, which one it was (`asset`), so the panel
 * always shows what the camera read. `title` heads the refusal; `message` is the reason (it never repeats the tag,
 * the card shows it); `accepts` lists what the model takes, when that helps.
 */
export type ScanRefusal = "nao_e_ativo" | "nao_encontrado" | "ja_na_pt" | "inativo" | "tipo" | "outro_local" | "local_nao_aceito"
export type ScanOutcome =
  | { ok: true; asset: Asset; places: Location[] }
  | { ok: false; reason: ScanRefusal; title: string; message: string; asset?: Asset; code?: string; accepts?: string }

export interface ScanContext {
  assetTypes: readonly TypeDef[]
  /** The model's accepted asset types; empty = any. */
  assetTypeIds: readonly string[]
  locations: readonly Location[]
  locationTypes: readonly TypeDef[]
  locationTypeIds: readonly string[]
  counts: PlaceCounts
  /** Place already chosen on the PT ("" = none) and the assets already on it. */
  locationId: string
  taken: readonly string[]
  /** The chosen model's name (SPEC 028: named in the refusal). */
  modelName?: string
}

const REFUSED = "Não pode entrar nesta PT"
/** "Bomba, Motor e Válvula"; past 5, "… e mais N". */
function namesText(names: string[]): string {
  const sorted = [...names].sort((a, b) => a.localeCompare(b, "pt-BR"))
  if (sorted.length > 5) return `${sorted.slice(0, 5).join(", ")} e mais ${sorted.length - 5}`
  return sorted.length > 1 ? `${sorted.slice(0, -1).join(", ")} e ${sorted.at(-1)}` : sorted[0] ?? ""
}

/** SPEC 028: what a QR that is not an asset's showed, cut at 40 characters. */
export function notAnAsset(text: string): ScanOutcome {
  const one = text.replace(/\s+/g, " ").trim()
  const shown = one.length > 40 ? `${one.slice(0, 40)}…` : one
  return { ok: false, reason: "nao_e_ativo", title: "QR Code não reconhecido", message: shown ? `Este QR Code não é de um ativo (lido: “${shown}”).` : "Este QR Code não é de um ativo." }
}

export function assetFromScan(code: string, asset: Asset | undefined, c: ScanContext): ScanOutcome {
  const model = c.modelName ? `O modelo “${c.modelName}”` : "O modelo escolhido"
  if (!asset) return { ok: false, reason: "nao_encontrado", code, title: "Ativo não encontrado", message: `Nenhum ativo com o código ${code}. Confira a etiqueta ou digite o código.` }
  if (c.taken.includes(asset.id)) return { ok: false, reason: "ja_na_pt", asset, title: "Este ativo já está nesta PT", message: "Nada a fazer: ele já está na lista de ativos." }
  if (asset.status !== "ativo") return { ok: false, reason: "inativo", asset, title: REFUSED, message: "Este ativo está inativo no cadastro." }
  if (c.assetTypeIds.length > 0 && !c.assetTypeIds.includes(asset.typeId)) {
    const type = c.assetTypes.find((t) => t.id === asset.typeId)?.label ?? "deste ativo"
    const accepted = c.assetTypeIds.map((id) => c.assetTypes.find((t) => t.id === id)?.label).filter((x): x is string => !!x)
    return { ok: false, reason: "tipo", asset, title: REFUSED, message: `${model} não aceita ativos do tipo ${type}.`, ...(accepted.length ? { accepts: `Aceita: ${namesText(accepted)}.` } : {}) }
  }
  const chosen = c.locations.find((l) => l.id === c.locationId)
  // Already under the place chosen on the PT: the place stays.
  if (chosen && asset.locationIds.some((id) => locationChain(c.locations, id).includes(chosen.id))) return { ok: true, asset, places: [chosen] }
  if (chosen && c.taken.length > 0) {
    const where = asset.locationIds[0] ? placePath(c.locations, asset.locationIds[0]) : "sem local"
    return { ok: false, reason: "outro_local", asset, title: REFUSED, message: `Este ativo está em ${where}. Esta PT é de ${placePath(c.locations, chosen.id)}: retire os outros ativos para trocar o local.` }
  }
  const places = asset.locationIds
    .map((id) => c.locations.find((l) => l.id === id))
    .filter((l): l is Location => !!l && choosable(l, c.locationTypes, c.locationTypeIds, c.counts))
  if (places.length === 0 || !placeOfAsset(asset, c.locations, c.locationTypes, c.locationTypeIds, c.counts)) {
    const where = asset.locationIds[0] ? placePath(c.locations, asset.locationIds[0]) : "sem local"
    return { ok: false, reason: "local_nao_aceito", asset, title: REFUSED, message: `${model} não aceita o local deste ativo (${where}).` }
  }
  return { ok: true, asset, places }
}

/** The one asset whose tag is exactly this one (the tag is unique ignoring case). */
export function exactAsset(items: readonly Asset[], code: string): Asset | undefined {
  const k = code.trim().toLowerCase()
  return items.find((a) => a.code.toLowerCase() === k)
}

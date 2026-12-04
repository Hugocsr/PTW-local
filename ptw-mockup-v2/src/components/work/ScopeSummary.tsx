import { PropertyList } from "@/components/shell/Page"
import { fmtWindowShort } from "@/core/permitFormat"
import type { Permit } from "@/permit/types"
import { label, locationPath, useRegistry } from "@/registry/store"

/**
 * Etapa 1 · Escopo as text, each datum once: what a PT asks for (service, model, place, assets, window,
 * team). One source for the Escopo read-only step and for the review before sending or signing, so whoever
 * signs sees what they authorise (which equipment, where, when, who).
 */
export function useScopeItems(permit: Permit, { brief = false }: { brief?: boolean } = {}) {
  const { state } = useRegistry()
  const tpl = state.templates.find((t) => t.id === permit.templateId)
  const ver = tpl?.versions.find((v) => v.id === permit.versionId)
  const team = Object.entries(permit.team).flatMap(([roleId, ids]) => ids.map((id) => `${state.people.find((p) => p.id === id)?.name ?? "Pessoa"} (${label(state.roleTypes, roleId)})`))
  const items = [
    { label: "Serviço", value: permit.scope, wide: true },
    { label: "Modelo", value: tpl ? `${tpl.name} v${ver?.number ?? ""}${ver && !ver.holdsEquipment ? " · não prende o equipamento" : ""}` : "Não informado", wide: true },
    { label: permit.assetIds.length === 1 ? "Ativo" : "Ativos", value: permit.assetIds.map((a) => { const x = state.assets.find((s) => s.id === a); return x ? `${x.code} · ${x.name}` : "Ativo não encontrado" }).join("; ") || "Não informado", wide: true },
    { label: "Local", value: locationPath(state.locations, permit.locationId).map((l) => l.name).join(" › ") || "Não informado", wide: true },
    { label: "Janela", value: fmtWindowShort(permit) },
    { label: "Equipe", value: team.join(" · ") || "Sem equipe indicada", wide: true },
  ]
  // The review keeps what is authorised; service and model are already in the dialog's title and the page.
  return brief ? items.filter((i) => i.label !== "Serviço" && i.label !== "Modelo") : items
}

export function ScopeSummary({ permit, brief, className }: { permit: Permit; brief?: boolean; className?: string }) {
  return <PropertyList flow className={className} items={useScopeItems(permit, { brief })} />
}

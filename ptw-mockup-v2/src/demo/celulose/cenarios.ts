/**
 * Modelos de PT prontos para validar, de uma vez, todos os estados das telas de modelo e versão:
 * ativa, rascunho pronto, rascunho com pendências, importado (sugerido) com e sem pendências e
 * histórico com versão arquivada. Só dados de demonstração, em memória, fora do bundle do app.
 *
 * Cada versão nasce de uma versão completa de buildDemoTemplates (via copyVersion, que gera ids
 * novos de etapa e assinatura), e só então recebe o estado que o cenário precisa. Família de ids
 * própria (0x0b40), sem colisão com os outros modelos.
 */
import type { PermitTemplate, SignSlot, Stage, TemplateVersion } from "@/registry/types"
import { seedUuid } from "@/registry/seedIds"
import { copyVersion } from "@/core/templateVersions"
import { buildDemoTemplates, type DemoCfg } from "./modelosDemo"
import { C } from "./ids"
import { LIST } from "./lists"

const at = (day: string, time = "09:00:00") => `${day}T${time}-03:00`
const CREATED = at("2026-11-24")
const ACTIVATED = at("2026-11-25")
/** SHA-256 fictício (64 hex) do pacote importado de demonstração. */
const SHA = "a1b2c3d4e5f60718293a4b5c6d7e8f90112233445566778899aabbccddeeff00"

/** Origem de importação válida, com um documento para o nome do arquivo aparecer na tela. */
const importSource = (): NonNullable<TemplateVersion["importSource"]> => ({
  pacote: { arquivo: "modelo-exemplo.ptw.json", sha256: SHA },
  documentos: [{ arquivo: "PT-formulario-planta.pdf", sha256: SHA, paginas: 4 }],
  ferramenta: "ptw-modelo-de-formulario (demonstração)",
  importadoEm: CREATED,
  trechos: {},
})

/** Tira o escopo e os cargos das assinaturas, para a versão cair em "Para ativar, falta:". */
function withPendencias(v: TemplateVersion): TemplateVersion {
  return {
    ...v,
    locationTypeIds: [], assetTypeIds: [], workTypeIds: [],
    stages: v.stages.map((st): Stage => ({ ...st, slots: st.slots.map((sl): SignSlot => ({ ...sl, roleIds: [], personId: null })) })),
  }
}

/** Monta os modelos de cenário a partir das versões completas de demonstração. */
export function buildScenarioTemplates(cfg: DemoCfg): PermitTemplate[] {
  const bases = buildDemoTemplates(cfg)
  const base = bases[1].versions[0] // Demo 2 (média, com bloqueio): completa e enxuta.
  const complexa = bases[2].versions[0]

  const draft = (from: TemplateVersion, number: number, note: string): TemplateVersion =>
    ({ ...copyVersion(from, number, CREATED), note })
  const active = (from: TemplateVersion, number: number, note: string): TemplateVersion =>
    ({ ...copyVersion(from, number, CREATED), number, status: "ativa", activatedAt: ACTIVATED, note })
  const archived = (from: TemplateVersion, number: number, note: string): TemplateVersion =>
    ({ ...copyVersion(from, number, CREATED), number, status: "arquivada", activatedAt: ACTIVATED, note })
  const suggested = (from: TemplateVersion, number: number, note: string): TemplateVersion =>
    ({ ...copyVersion(from, number, CREATED), note, origin: "sugerida", sourceSha256: SHA, importSource: importSource() })

  const tpl = (n: number, name: string, versions: TemplateVersion[]): PermitTemplate =>
    ({ id: seedUuid(0x0b40, n), name, retentionClass: "pt", revision: 1, updatedAt: ACTIVATED, versions })

  return [
    // 1. Uma versão ativa, feita à mão, completa.
    tpl(1, "Cenário · Ativa (manual)", [
      active(base, 1, "Versão em uso, criada à mão"),
    ]),
    // 2. Ativa v1 + um rascunho v2 completo, pronto para ativar (sem pendências).
    tpl(2, "Cenário · Rascunho pronto (manual)", [
      active(base, 1, "Versão em uso"),
      draft(base, 2, "Nova versão completa, pronta para ativar"),
    ]),
    // 3. Só um rascunho incompleto: sem escopo e sem cargo nas assinaturas (abre o cartão "Para ativar, falta:").
    tpl(3, "Cenário · Rascunho com pendências", [
      withPendencias(draft(base, 1, "Rascunho a completar antes de ativar")),
    ]),
    // 4. Rascunho importado (sugerido), completo: mostra o selo "Importada" sem pendências.
    tpl(4, "Cenário · Importado (sugerido)", [
      suggested(complexa, 1, "Sugerida pela importação, revisar e ativar"),
    ]),
    // 5. Rascunho importado e incompleto: selo "Importada" junto do cartão de pendências.
    tpl(5, "Cenário · Importado com pendências", [
      withPendencias(suggested(complexa, 1, "Sugerida pela importação, ainda a completar")),
    ]),
    // 6. Histórico: uma versão arquivada mais a ativa atual.
    tpl(6, "Cenário · Com arquivada", [
      archived(base, 1, "Versão anterior, substituída"),
      active(base, 2, "Versão em uso"),
    ]),
  ]
}

/** Os modelos de cenário da fábrica de celulose (mesmo cfg de demoTemplates). */
export const scenarioTemplates: PermitTemplate[] = buildScenarioTemplates({
  roles: C.role, perigosListId: LIST.perigos, statuses: true,
  locationTypeIds: [C.locationType.area, C.locationType.sala, C.locationType.ponto, C.locationType.patio],
  assetTypeIds: Object.values(C.assetType),
})

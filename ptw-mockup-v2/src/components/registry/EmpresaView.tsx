import { Page, PageHeader } from "@/components/shell/Page"
import { AppearanceView } from "./AppearanceView"

/**
 * Configurações da empresa: a área da instalação, aberta pela empresa no topo da sidebar (não é item de menu).
 * Hoje é a Identidade visual (símbolo, nome e cores). Razão social e CNPJ voltam aqui quando houver onde gravá-los
 * e aí entram no cabeçalho da PT impressa. A localização e o nome das fábricas moram por planta, na Gestão de Ativos.
 */
export function EmpresaView() {
  return (
    <Page size="narrow">
      <PageHeader title="Configurações da empresa" meta="Nome, ícone e cores desta instalação. Valem para todas as telas; a pré-visualização fica aqui até você aplicar." />
      <AppearanceView embedded />
    </Page>
  )
}

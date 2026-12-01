import { PlugIcon } from "lucide-react"
import { EmptyState } from "@/components/shell/EmptyState"
import { Page, PageHeader } from "@/components/shell/Page"
import { useT } from "@/components/shell/i18n"

/**
 * Integrações (SSO, e-mail, webhooks, API): entrada do menu Configurações. A tela em si entra depois;
 * por ora, um estado vazio marca o lugar sem prometer função que ainda não existe.
 */
export function IntegrationsView() {
  const { t } = useT()
  return (
    <Page>
      <PageHeader title={t("ig.title")} meta={t("ig.meta")} />
      <div className="flex min-h-[18rem] items-center justify-center rounded-2xl border bg-card p-6 shadow-elev-2">
        <EmptyState icon={PlugIcon} title={t("ig.soon")} description={t("ig.soonDesc")} />
      </div>
    </Page>
  )
}

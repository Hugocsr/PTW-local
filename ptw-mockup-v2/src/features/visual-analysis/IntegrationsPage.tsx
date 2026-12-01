/** Configuração › Integrações: liga, desliga e testa a verificação visual na unidade. A credencial nunca aparece aqui. */
import { useEffect, useState } from "react"
import { InfoIcon, LoaderCircleIcon, PlugZapIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Page, PageHeader } from "@/components/shell/Page"
import { NAV } from "@/components/shell/nav"
import { StatusBadge } from "@/components/shell/Status"
import { useClient } from "./host"
import { resetCatalogs } from "./store"
import type { IntegrationStatus } from "./types"

const SITUATION: Record<IntegrationStatus["situation"], { text: string; tone: "ok" | "pending" | "attention" | "stop" | "neutral" }> = {
  ativa: { text: "Ativa", tone: "ok" },
  desabilitada: { text: "Desabilitada", tone: "neutral" },
  sem_provedor: { text: "Sem provedor no servidor", tone: "attention" },
  sem_credencial: { text: "Sem credencial no servidor", tone: "attention" },
  sem_resposta: { text: "Sem resposta no último teste", tone: "stop" },
}

export function IntegrationsPage() {
  const { client } = useClient()
  const [st, setSt] = useState<IntegrationStatus | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [tested, setTested] = useState<string | null>(null)

  useEffect(() => {
    let live = true
    void client.integration().then((r) => { if (!live) return; if (r.ok) setSt(r.data); else setError(r.message) })
    return () => { live = false }
  }, [client])

  const apply = async (fn: () => ReturnType<typeof client.integration>, after?: (s: IntegrationStatus) => string) => {
    setBusy(true); setError(null); setTested(null)
    const r = await fn()
    setBusy(false)
    if (!r.ok) { setError(r.down ? "O servidor não respondeu." : r.message); return }
    setSt(r.data); resetCatalogs()
    if (after) setTested(after(r.data))
  }

  if (!st) return <Page><PageHeader icon={NAV.integracoes.icon} title="Integrações" />{error ? <p className="type-body" role="alert">{error}</p> : <p className="type-meta" role="status">Carregando…</p>}</Page>
  const sit = SITUATION[st.situation]
  return (
    <Page>
      <PageHeader icon={NAV.integracoes.icon} title="Integrações" />
      <section aria-labelledby="int-visao" className="flex max-w-2xl flex-col gap-4 rounded-lg border bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="int-visao" className="type-heading flex items-center gap-2"><PlugZapIcon className="size-4" aria-hidden />{st.provider?.label ?? "Verificação visual por foto"} · Painéis elétricos</h2>
          <StatusBadge tone={sit.tone}>{sit.text}</StatusBadge>
        </div>
        <p className="type-body">Lê a foto de um painel elétrico e aponta o que merece conferência humana (componentes expostos, dano térmico, objeto, água…).</p>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 type-body">
          <dt className="type-meta">Provedor</dt><dd>{st.provider ? `${st.provider.label}${st.version ? ` (versão do modelo: ${st.version})` : ""}` : "Nenhum configurado no servidor"}</dd>
          <dt className="type-meta">Nesta unidade</dt><dd>{st.enabled ? "Habilitada" : "Desabilitada"}</dd>
          <dt className="type-meta">Credencial</dt><dd>{st.credential === "configured" ? "Configurada no servidor (não é exibida)" : st.credential === "missing" ? "Ausente no servidor" : "Não se aplica"}</dd>
          <dt className="type-meta">Último teste</dt><dd>{st.lastTestAt ? `${new Date(st.lastTestAt).toLocaleString("pt-BR")} · ${st.lastTestOk ? "Pronta" : "Sem resposta"}` : "Nunca testada"}</dd>
          <dt className="type-meta">Uso no mês</dt><dd>{st.usageMonth} {st.usageMonth === 1 ? "análise" : "análises"}</dd>
        </dl>
        <p className="flex items-start gap-2 rounded-md bg-surface-well px-3 py-2 type-meta"><InfoIcon className="mt-px size-3.5 shrink-0" aria-hidden />As fotos analisadas são enviadas a um serviço externo. Combine com a segurança da informação o que pode ser enviado.</p>
        <div className="flex flex-wrap gap-2">
          {st.enabled
            ? <Button variant="outline" className="min-h-11 md:min-h-9" disabled={busy} onClick={() => void apply(() => client.setIntegration(false))}>Desabilitar nesta unidade</Button>
            : <Button className="min-h-11 md:min-h-9" disabled={busy || !st.provider} onClick={() => setConfirm(true)}>Habilitar nesta unidade</Button>}
          <Button variant="outline" className="min-h-11 md:min-h-9" disabled={busy || !st.provider}
            onClick={() => void apply(() => client.testIntegration(), (s) => (s.lastTestOk ? "Conexão pronta." : "O serviço não respondeu."))}>
            {busy && <LoaderCircleIcon data-icon="inline-start" className="animate-spin" />}Testar conexão
          </Button>
        </div>
        <p role="status" aria-live="polite" className="type-body">{tested}</p>
        {error && <p role="alert" className="type-body text-st-stop-fg">{error}</p>}
      </section>
      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Habilitar a verificação visual?</DialogTitle>
            <DialogDescription>As fotos de painéis analisadas serão enviadas a um serviço externo. Habilite só depois de combinar com a segurança da informação o que pode ser enviado.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" className="min-h-11 md:min-h-9" onClick={() => setConfirm(false)}>Cancelar</Button>
            <Button className="min-h-11 md:min-h-9" onClick={() => { setConfirm(false); void apply(() => client.setIntegration(true)) }}>Habilitar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Page>
  )
}

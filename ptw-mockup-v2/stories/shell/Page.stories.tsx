import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState, type ReactNode } from "react"
import { FileInputIcon, FileTextIcon, PlusIcon } from "lucide-react"
import { Page, PageHeader, PageSection, PanelCard, PropertyList, ListToolbar } from "@/components/shell/Page"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"

/**
 * Peças da moldura (`@/components/shell/Page`): cabeçalho, seção, lista de propriedades e barra de lista.
 * Toda tela do app usa estas peças (uma `Page` por tela, nunca larguras ou cabeçalhos próprios). Esta story
 * importa os **componentes reais**: mexer em `Page.tsx` muda o app e o Storybook juntos.
 */
const meta: Meta = {
  title: "Layout/Page",
  tags: ["autodocs"],
  parameters: { layout: "padded" },
}
export default meta
type Story = StoryObj

/** Reproduz a moldura do app (barra do topo + main com gutter + Page) para a faixa aparecer de ponta a ponta. */
function Frame({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-[18rem] bg-surface-canvas">
      <div className="flex h-16 items-center border-b bg-background px-4 text-sm text-muted-foreground lg:px-6">Barra do topo (não faz parte deste componente)</div>
      <main className="flex flex-col gap-5 px-4 pt-5 pb-8 md:px-6 md:pt-6 lg:px-8">
        <Page>{children}</Page>
      </main>
    </div>
  )
}

export const Cabecalho: Story = {
  name: "PageHeader · list",
  parameters: { layout: "fullscreen" },
  render: () => (
    <Frame>
      <PageHeader
        icon={FileTextIcon}
        title="Modelos de PT"
        count={12}
        actions={{
          secondary: [{ label: "Importar modelo", icon: FileInputIcon }],
          primary: { label: "Novo modelo", icon: PlusIcon },
        }}
      />
      <p className="type-body text-muted-foreground">O conteúdo da página começa aqui, alinhado ao título da faixa.</p>
    </Frame>
  ),
}

export const CabecalhoDetalhe: Story = {
  name: "PageHeader · detail",
  parameters: { layout: "fullscreen" },
  render: () => (
    <Frame>
      <PageHeader
        back={{ label: "Modelos de PT" }}
        title="Trabalho a quente"
        meta={<Badge variant="secondary">Versão ativa</Badge>}
        actions={{
          primary: { label: "Nova versão", icon: PlusIcon },
          secondary: [{ label: "Testar" }],
          menu: [{ label: "Renomear" }, { label: "Remover", destructive: true }],
        }}
      />
      <p className="type-body text-muted-foreground">Uma tela de detalhe traz o voltar no lugar do ícone.</p>
    </Frame>
  ),
}

export const Secoes: Story = {
  name: "PageSection · with action",
  render: () => (
    <div className="flex max-w-2xl flex-col gap-8">
      <PageSection title="Escopo" action={<Button variant="ghost" size="sm"><PlusIcon data-icon="inline-start" />Item</Button>}>
        <p className="type-body text-muted-foreground">Onde e em que o modelo se aplica.</p>
      </PageSection>
      <PageSection title="Fluxo de assinaturas">
        <p className="type-body text-muted-foreground">Quem assina, em que ordem, e quando cada assinatura é exigida.</p>
      </PageSection>
    </div>
  ),
}

export const Propriedades: Story = {
  name: "PropertyList",
  render: () => (
    <div className="max-w-2xl">
      <PropertyList
        items={[
          { label: "Estado", value: <Badge variant="secondary">Ativa</Badge> },
          { label: "Emitente", value: "Ana Pereira" },
          { label: "Equipamento", value: "Caldeira de recuperação" },
          { label: "Janela", value: "27/11 08:00 até 27/11 17:00" },
        ]}
      />
    </div>
  ),
}

/** Cartão do painel lateral (`PanelCard`): o mesmo para os fatos da versão e para "Para ativar, falta"; 24px por dentro. */
export const CartaoDoPainel: Story = {
  name: "PanelCard",
  render: () => (
    <div className="flex max-w-sm flex-col gap-6">
      <PanelCard>
        <PropertyList flow items={[
          { label: "Origem", value: "Manual" },
          { label: "Etapas", value: "7" },
          { label: "Assinaturas", value: "6" },
        ]} />
      </PanelCard>
      <PanelCard role="status">
        <p className="type-section">Para ativar, falta:</p>
        <p className="type-meta">Etapa 1 · Escopo: escolha ao menos um tipo de local</p>
      </PanelCard>
    </div>
  ),
}

export const Barra: Story = {
  name: "ListToolbar",
  render: () => {
    const Demo = () => {
      const [q, setQ] = useState("")
      const rows = ["Trabalho a quente", "Trabalho em altura", "Espaço confinado", "Elétrica NR-10"]
      const shown = rows.filter((r) => r.toLowerCase().includes(q.toLowerCase()))
      return (
        <ListToolbar
          search={{ value: q, onChange: setQ, label: "Buscar modelo" }}
          filtering={q.length > 0}
          onClear={() => setQ("")}
          count={{ shown: shown.length, total: rows.length, noun: ["modelo", "modelos"] }}
        >
          <ul className="flex flex-col divide-y rounded-lg border">
            {shown.map((r) => (
              <li key={r} className="px-3 py-2.5 type-body">{r}</li>
            ))}
          </ul>
        </ListToolbar>
      )
    }
    return <Demo />
  },
}

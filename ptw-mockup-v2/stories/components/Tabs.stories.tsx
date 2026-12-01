import type { Meta, StoryObj } from "@storybook/react-vite"
import { ArrowDownUpIcon, EyeIcon, FileTextIcon, HistoryIcon, MapPinIcon, UsersIcon, WorkflowIcon } from "lucide-react"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"

/**
 * Abas do DS (`@/components/ui/tabs`, SGI Forces): sublinhadas por padrão (`variant="line"`), com a ativa
 * em primária. `variant="default"` mantém o segmentado para alternâncias curtas. Esta story importa o
 * **componente real**: mexer em `tabs.tsx` muda o app e o Storybook juntos.
 *
 * **Orientação:** horizontal (padrão) ou `orientation="vertical"`, que vira um índice à esquerda (trilho
 * fino cinza, barra da primária na aba ativa, rótulos alinhados à esquerda). O indicador fica sempre do
 * lado da lista: embaixo na horizontal, à esquerda na vertical. Telas largas usam o índice vertical; abaixo
 * de 1024px a própria tela troca para a barra horizontal no topo (alternando `orientation` por `useIsMobile`).
 */
const meta: Meta<typeof Tabs> = {
  title: "Components/Tabs",
  component: Tabs,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
}
export default meta
type Story = StoryObj<typeof Tabs>

export const SemIcone: Story = {
  name: "No icon · permit detail",
  render: () => (
    <Tabs defaultValue="formulario" className="max-w-xl">
      <TabsList>
        <TabsTrigger value="formulario">Formulário</TabsTrigger>
        <TabsTrigger value="equipe">Equipe</TabsTrigger>
        <TabsTrigger value="historico">Histórico</TabsTrigger>
      </TabsList>
      <TabsContent value="formulario" className="pt-4 text-muted-foreground">Respostas do formulário da PT.</TabsContent>
      <TabsContent value="equipe" className="pt-4 text-muted-foreground">Pessoas indicadas e seus cargos.</TabsContent>
      <TabsContent value="historico" className="pt-4 text-muted-foreground">A trilha de auditoria desta PT.</TabsContent>
    </Tabs>
  ),
}

export const ComIcone: Story = {
  name: "With icon",
  render: () => (
    <Tabs defaultValue="formulario" className="max-w-xl">
      <TabsList>
        <TabsTrigger value="formulario"><FileTextIcon data-icon="inline-start" />Formulário</TabsTrigger>
        <TabsTrigger value="equipe"><UsersIcon data-icon="inline-start" />Equipe</TabsTrigger>
        <TabsTrigger value="historico"><HistoryIcon data-icon="inline-start" />Histórico</TabsTrigger>
      </TabsList>
      <TabsContent value="formulario" className="pt-4 text-muted-foreground">Respostas do formulário da PT.</TabsContent>
      <TabsContent value="equipe" className="pt-4 text-muted-foreground">Pessoas indicadas e seus cargos.</TabsContent>
      <TabsContent value="historico" className="pt-4 text-muted-foreground">A trilha de auditoria desta PT.</TabsContent>
    </Tabs>
  ),
}

/**
 * Índice vertical (`orientation="vertical"`): o padrão da tela de versão do modelo. O trilho fino cinza é a
 * própria borda esquerda da lista; a aba ativa ganha a barra da primária sobre ela (modelo OutSystems).
 * A largura do trilho fica com quem usa (aqui `w-52`).
 */
export const Vertical: Story = {
  name: "Vertical · index rail",
  render: () => (
    <Tabs defaultValue="escopo" orientation="vertical" className="max-w-2xl">
      <TabsList className="w-52 shrink-0">
        <TabsTrigger value="escopo"><MapPinIcon data-icon="inline-start" />Escopo</TabsTrigger>
        <TabsTrigger value="fluxo"><WorkflowIcon data-icon="inline-start" />Fluxo</TabsTrigger>
        <TabsTrigger value="previa"><EyeIcon data-icon="inline-start" />Pré-visualização</TabsTrigger>
        <TabsTrigger value="io"><ArrowDownUpIcon data-icon="inline-start" />Exportar e importar</TabsTrigger>
      </TabsList>
      <TabsContent value="escopo" className="text-muted-foreground">Onde e sobre o quê a PT vale.</TabsContent>
      <TabsContent value="fluxo" className="text-muted-foreground">Cada etapa: o que é preenchido e quem assina.</TabsContent>
      <TabsContent value="previa" className="text-muted-foreground">Tudo junto, como a PT fica preenchida.</TabsContent>
      <TabsContent value="io" className="text-muted-foreground">Exportar o modelo ou importar outra versão.</TabsContent>
    </Tabs>
  ),
}

export const Segmentadas: Story = {
  name: "Segmented",
  render: () => (
    <Tabs defaultValue="abertas" className="max-w-xl">
      <TabsList variant="default">
        <TabsTrigger value="abertas">Abertas</TabsTrigger>
        <TabsTrigger value="finalizadas">Finalizadas</TabsTrigger>
      </TabsList>
      <TabsContent value="abertas" className="pt-4 text-muted-foreground">PTs em andamento.</TabsContent>
      <TabsContent value="finalizadas" className="pt-4 text-muted-foreground">PTs encerradas, canceladas ou expiradas.</TabsContent>
    </Tabs>
  ),
}

import type { Meta, StoryObj } from "@storybook/react-vite"
import { Button } from "@/components/ui/button"
import { RequiredLegend } from "@/components/ui/required"
import { ActionBar } from "@/components/shell/ActionBar"

/**
 * Barra de ação fixa no rodapé da página (`ActionBar`, `@/components/shell/ActionBar`): o fundo e a borda vão de
 * ponta a ponta, o conteúdo fica na moldura. À esquerda a ação discreta (Excluir rascunho, Voltar); à direita o
 * motivo de a primária esperar ou a legenda, e os botões, a primária por último. No celular o motivo fica numa linha acima e a ação discreta divide a linha com os botões (44 px).
 * Um lugar só para a ação da tela: substitui as barras escritas à mão.
 */
const meta: Meta<typeof ActionBar> = {
  title: "Shell/ActionBar",
  component: ActionBar,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  decorators: [(Story) => <div className="flex min-h-64 flex-col justify-end px-4 pb-8 md:px-6 lg:px-8"><Story /></div>],
}
export default meta
type Story = StoryObj<typeof ActionBar>

export const ComMotivo: Story = {
  name: "Primária esperando, com o motivo",
  render: () => (
    <ActionBar start={<Button variant="ghost">Excluir rascunho</Button>} note={<span>Escolha ao menos um ativo.</span>}>
      <Button disabled>Continuar para Solicitação</Button>
    </ActionBar>
  ),
}

export const Pronta: Story = {
  name: "Pronta para seguir",
  render: () => (
    <ActionBar start={<Button variant="ghost">Voltar para Escopo</Button>} note={<RequiredLegend />}>
      <Button variant="outline">Devolver</Button>
      <Button>Revisar e enviar</Button>
    </ActionBar>
  ),
}

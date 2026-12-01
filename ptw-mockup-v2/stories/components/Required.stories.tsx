import type { Meta, StoryObj } from "@storybook/react-vite"
import { RequiredMark, RequiredLegend } from "@/components/ui/required"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

/**
 * SPEC 018: o campo obrigatório leva um asterisco vermelho depois do rótulo; o opcional não leva nada
 * (a palavra "opcional" nunca aparece no fluxo da PT). A legenda explica o asterisco no rodapé da tela.
 */
const meta: Meta<typeof RequiredMark> = {
  title: "Components/Required field",
  component: RequiredMark,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
}
export default meta
type Story = StoryObj<typeof RequiredMark>

export const Campo: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div className="flex w-80 flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label className="flex items-center gap-1">
          Executante
          <RequiredMark />
        </Label>
        <Input placeholder="Nome de quem executa" />
      </div>
      <div className="flex flex-col gap-2">
        <Label>Observação</Label>
        <Input placeholder="Sem marca, não é obrigatório" />
      </div>
      <RequiredLegend />
    </div>
  ),
}

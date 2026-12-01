import type { Meta, StoryObj } from "@storybook/react-vite"
import { InfoIcon } from "lucide-react"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { Button } from "@/components/ui/button"

/**
 * Dica do DS (`@/components/ui/tooltip`, Radix): texto curto que aparece ao focar ou passar o mouse sobre
 * um controle. Use para explicar um ícone, nunca para informação essencial. Precisa de um `TooltipProvider`
 * por perto. Esta story importa o **componente real**: mexer em `tooltip.tsx` muda o app e o Storybook juntos.
 */
const meta: Meta<typeof Tooltip> = {
  title: "Components/Tooltip",
  component: Tooltip,
  tags: ["autodocs"],
  parameters: { layout: "centered" },
  decorators: [
    (Story) => (
      <TooltipProvider>
        <Story />
      </TooltipProvider>
    ),
  ],
}
export default meta
type Story = StoryObj<typeof Tooltip>

export const EmIcone: Story = {
  name: "On icon button",
  render: () => (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="outline" size="icon" aria-label="Sobre o prazo máximo">
          <InfoIcon />
        </Button>
      </TooltipTrigger>
      <TooltipContent>Prazo máximo da janela, por versão do modelo.</TooltipContent>
    </Tooltip>
  ),
}

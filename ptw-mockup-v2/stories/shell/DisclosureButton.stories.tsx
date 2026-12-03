import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { Collapsible, CollapsibleTrigger } from "@/components/ui/collapsible"
import { DisclosureButton, DisclosureContent } from "@/components/shell/DisclosureButton"

/**
 * Cabeçalho de um bloco recolhível, todo clicável (`DisclosureButton`, `@/components/shell/DisclosureButton`):
 * o título do bloco e, no fim, a seta de 20px na cor do texto, sem borda e sem fundo; ao passar o mouse a área
 * clicável ganha um fundo cinza claro e há anel de foco no teclado. Seta para baixo fechado, para cima aberto. Com margem negativa e o mesmo
 * padding, a borda do cartão também é clicável (o cartão inteiro quando fechado). O conteúdo vai em
 * `DisclosureContent`, que abre e fecha deslizando (sem movimento quando o sistema pede menos movimento).
 * Usado em "Para ativar, falta".
 */
const meta: Meta<typeof DisclosureButton> = {
  title: "Shell/DisclosureButton",
  component: DisclosureButton,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
}
export default meta
type Story = StoryObj<typeof DisclosureButton>

export const ComBloco: Story = {
  name: "Com um bloco recolhível",
  parameters: { controls: { disable: true } },
  render: function Render() {
    const [open, setOpen] = useState(true)
    return (
      <Collapsible open={open} onOpenChange={setOpen} className="flex max-w-sm flex-col rounded-2xl border bg-card p-6">
        <CollapsibleTrigger asChild>
          <DisclosureButton open={open} className={open ? "-mx-6 -mt-6 -mb-6 rounded-b-none p-6" : "-m-6 p-6"}>
            <span className="min-w-0 flex-1 type-section">Para ativar, falta:</span>
          </DisclosureButton>
        </CollapsibleTrigger>
        <DisclosureContent>
          <p className="mt-6 type-meta">Etapa 1 · Escopo: escolha ao menos um tipo de local</p>
        </DisclosureContent>
      </Collapsible>
    )
  },
}

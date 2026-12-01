import type { Meta, StoryObj } from "@storybook/react-vite"
import { Flag } from "@/components/shell/Flag"

/**
 * Bandeiras inline (SVG) do seletor de idioma: Brasil (pt) e Estados Unidos (en). São decorativas
 * (`aria-hidden`): quem dá o significado acessível é o nome do idioma ao lado. Proporção 7:5; o tamanho
 * vem do `className`. Usadas por `LanguageToggle`; nunca sozinhas como "bandeira = país" numa tela de dados.
 */
const meta: Meta<typeof Flag> = {
  title: "Components/Flag",
  component: Flag,
  tags: ["autodocs"],
  args: { lang: "pt" },
  argTypes: { lang: { control: "inline-radio", options: ["pt", "en"] } },
  parameters: { layout: "padded" },
}
export default meta
type Story = StoryObj<typeof Flag>

export const Playground: Story = {}

/** Como aparecem no seletor: bandeira na frente do nome do idioma. */
export const NoSeletor: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div className="flex w-56 flex-col gap-2">
      <div className="flex items-center gap-2 type-body">
        <Flag lang="pt" />
        Português
      </div>
      <div className="flex items-center gap-2 type-body">
        <Flag lang="en" />
        English
      </div>
    </div>
  ),
}

/** O tamanho segue o `className`: a mesma bandeira pequena, média e grande. */
export const Tamanhos: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div className="flex items-end gap-4">
      <Flag lang="pt" className="h-3 w-[1.05rem]" />
      <Flag lang="pt" className="h-5 w-7" />
      <Flag lang="pt" className="h-10 w-14" />
    </div>
  ),
}

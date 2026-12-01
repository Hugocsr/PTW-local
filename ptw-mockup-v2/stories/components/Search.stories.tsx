import type { Meta, StoryObj } from "@storybook/react-vite"
import { SearchField } from "@/components/ui/search-field"

/**
 * **Busca do cabeçalho** (`@/components/ui/search-field`) — recolhida é só a lupa; ao passar o mouse ou
 * focar, cresce e vira o campo inteiro (placeholder + atalho) e assim permanece. Ao sair o mouse e perder
 * o foco, volta a ser só a lupa. `onActivate` abre a busca de verdade (o diálogo ⌘K); o atalho é global.
 *
 * Passe o mouse por cima (ou dê Tab até ela) para ver abrir.
 */
const meta: Meta<typeof SearchField> = {
  title: "Components/Search",
  component: SearchField,
  tags: ["autodocs"],
  parameters: { layout: "centered" },
}
export default meta
type Story = StoryObj<typeof SearchField>

/** No cabeçalho ela fica à direita; recolhida ocupa só 40px. */
export const Padrao: Story = {
  name: "Expanding search",
  render: () => (
    <div className="flex w-[32rem] items-center justify-end rounded-lg border bg-background px-4 py-3">
      <SearchField shortcut="⌘ K" onActivate={() => {}} />
    </div>
  ),
}

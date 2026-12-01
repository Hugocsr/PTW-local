import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { Chip } from "@/components/ui/chip"

/**
 * **Chip** (`@/components/ui/chip`) — etiqueta compacta e removível. Com `onRemove`, mostra um **X** que
 * exclui o item (único alvo clicável); sem ele, é só uma etiqueta. Usos: itens de um multiselect, equipe
 * de uma PT, filtros aplicados. Fundo `surface-well`, borda `border`, texto `foreground` — tokens do DS.
 */
const meta: Meta<typeof Chip> = {
  title: "Components/Chip",
  component: Chip,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
}
export default meta
type Story = StoryObj<typeof Chip>

const EQUIP = ["Caldeira de recuperação", "Digestor contínuo", "Evaporador de licor", "Turbo gerador 2"]

export const Removivel: Story = {
  name: "Removable · with X",
  render: () => {
    const Demo = () => {
      const [itens, setItens] = useState(EQUIP)
      return (
        <div className="flex max-w-md flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            {itens.map((e) => (
              <Chip key={e} onRemove={() => setItens((xs) => xs.filter((x) => x !== e))} removeLabel={`Remover ${e}`}>
                {e}
              </Chip>
            ))}
          </div>
          {itens.length === 0 && (
            <p className="text-sm text-muted-foreground">
              Nenhum equipamento.{" "}
              <button type="button" className="font-medium text-primary hover:underline" onClick={() => setItens(EQUIP)}>
                Restaurar
              </button>
            </p>
          )}
        </div>
      )
    }
    return <Demo />
  },
}

export const Etiqueta: Story = {
  name: "Tag · not removable",
  render: () => (
    <div className="flex flex-wrap gap-2">
      <Chip>NR-33</Chip>
      <Chip>Espaço confinado</Chip>
      <Chip>Trabalho a quente</Chip>
    </div>
  ),
}

export const NoCampo: Story = {
  name: "Selected in field",
  render: () => {
    const Demo = () => {
      const [itens, setItens] = useState(EQUIP.slice(0, 3))
      return (
        <div className="flex w-80 flex-col gap-2">
          <span className="text-sm font-medium">Equipamentos</span>
          <div className="flex min-h-11 flex-wrap items-center gap-2 rounded-lg border border-input bg-background p-2 md:min-h-9">
            {itens.length === 0 && <span className="px-1 text-sm text-muted-foreground">Nenhum selecionado</span>}
            {itens.map((e) => (
              <Chip key={e} onRemove={() => setItens((xs) => xs.filter((x) => x !== e))} removeLabel={`Remover ${e}`}>
                {e}
              </Chip>
            ))}
          </div>
        </div>
      )
    }
    return <Demo />
  },
}

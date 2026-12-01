import type { Meta, StoryObj } from "@storybook/react-vite"
import { ScrollArea } from "@/components/ui/scroll-area"

/**
 * **Scroll area** (`@/components/ui/scroll-area`, Radix): rolagem com barra fina do DS. No app guarda a
 * prévia de JSON no Testar do modelo, mantendo a altura fixa enquanto o conteúdo rola.
 */
const meta: Meta = {
  title: "Components/Scroll area",
  tags: ["autodocs"],
  parameters: { layout: "padded" },
}
export default meta
type Story = StoryObj

const SNAP = JSON.stringify(
  {
    modelo: "Trabalho a quente",
    versao: 7,
    prende_equipamento: true,
    etapas: [
      { n: 1, titulo: "Isolamento", perguntas: 6, assinaturas: ["Executante", "Emitente"] },
      { n: 2, titulo: "Liberação da área", perguntas: 4, assinaturas: ["Operação"] },
      { n: 3, titulo: "Execução", perguntas: 9, assinaturas: ["Executante"] },
      { n: 4, titulo: "Encerramento", perguntas: 3, assinaturas: ["Emitente", "Operação"] },
    ],
  },
  null,
  2,
)

export const Padrao: Story = {
  name: "Prévia rolável",
  render: () => (
    <div className="max-w-md">
      <ScrollArea className="h-72 rounded-md border bg-muted/40">
        <pre className="p-3 type-data">{SNAP}</pre>
      </ScrollArea>
    </div>
  ),
}

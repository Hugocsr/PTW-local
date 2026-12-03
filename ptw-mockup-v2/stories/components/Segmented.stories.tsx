import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { ListIcon, ClockIcon, LayoutGridIcon, RowsIcon } from "lucide-react"
import { Segmented, type SegmentedOption } from "@/components/ui/segmented"

/**
 * Segmented (switcher) do DS (`@/components/ui/segmented`): trilho de cantos arredondados com leve tom da
 * marca e item ativo numa pílula branca embutida. Esta story importa o **componente real**.
 *
 * **Quando usar:** (1) alternar o **modo de exibição** da mesma página (Lista × Linha do tempo, Cartões ×
 * Tabela) e (2) uma **escolha única em formulário** (ex.: "Quem assina"). Para trocar painéis de conteúdo use
 * *Tabs*; para filtros de uma ou várias escolhas use o *ToggleGroup* com borda (ver *Selection*). O trilho é
 * cinza puxado por `--primary`, então acompanha a identidade visual (azul, lilás, etc.).
 *
 * **Tamanhos (`size`):** `sm` = 40px (igual ao Input padrão `h-10`, para encaixar com um campo ao lado) e
 * `md` = 44px (alvo de toque maior, para uso solto). No "Prazo máximo da janela" usamos `sm`, ao lado do
 * número (Horas × Dias), nos mesmos 40px do campo.
 */
const meta: Meta<typeof Segmented> = {
  title: "Components/Segmented",
  component: Segmented,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
}
export default meta
type Story = StoryObj<typeof Segmented>

const VISTA: SegmentedOption[] = [
  { value: "documentos", label: "Lista de documentos" },
  { value: "linha", label: "Linha do tempo" },
]

export const Padrao: Story = {
  name: "Default · two modes",
  render: () => {
    const Demo = () => {
      const [v, setV] = useState("documentos")
      return <Segmented options={VISTA} value={v} onValueChange={setV} aria-label="Modo de exibição" />
    }
    return <Demo />
  },
}

const VISTA_ICONE: SegmentedOption[] = [
  { value: "documentos", label: "Lista de documentos", icon: ListIcon },
  { value: "linha", label: "Linha do tempo", icon: ClockIcon },
]

export const ComIcone: Story = {
  name: "With icons",
  render: () => {
    const Demo = () => {
      const [v, setV] = useState("documentos")
      return <Segmented options={VISTA_ICONE} value={v} onValueChange={setV} aria-label="Modo de exibição" />
    }
    return <Demo />
  },
}

const EXIBICAO: SegmentedOption[] = [
  { value: "cartoes", label: "Cartões", icon: LayoutGridIcon },
  { value: "tabela", label: "Tabela", icon: RowsIcon },
  { value: "linha", label: "Linha do tempo", icon: ClockIcon },
]

export const Tres: Story = {
  name: "Three modes",
  render: () => {
    const Demo = () => {
      const [v, setV] = useState("cartoes")
      return <Segmented options={EXIBICAO} value={v} onValueChange={setV} aria-label="Exibição do quadro" />
    }
    return <Demo />
  },
}

/**
 * Os dois tamanhos lado a lado. `sm` = 40px, encaixa na altura de um campo do DS; `md` = 44px, toque maior.
 * Os botões preenchem a altura do trilho (o pai é `items-stretch`), então o encaixe é exato.
 */
export const Tamanhos: Story = {
  name: "Sizes · sm and md",
  render: () => {
    const Demo = () => {
      const [a, setA] = useState("horas")
      const [b, setB] = useState("horas")
      const unidade: SegmentedOption[] = [{ value: "horas", label: "Horas" }, { value: "dias", label: "Dias" }]
      return (
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-1">
            <span className="type-label text-muted-foreground">sm (40px, altura de campo)</span>
            <Segmented size="sm" options={unidade} value={a} onValueChange={setA} aria-label="Unidade (sm)" />
          </div>
          <div className="flex flex-col gap-1">
            <span className="type-label text-muted-foreground">md (44px, toque maior)</span>
            <Segmented size="md" options={unidade} value={b} onValueChange={setB} aria-label="Unidade (md)" />
          </div>
        </div>
      )
    }
    return <Demo />
  },
}

/**
 * O **mesmo** Segmented, usado para uma **escolha única em formulário** (ex.: "Quem assina": Cargo × Pessoa),
 * no lugar do antigo ToggleGroup com borda. Não é um componente à parte: é o mesmo formato dos demais.
 */
export const EscolhaUnica: Story = {
  name: "Single choice · form",
  render: () => {
    const Demo = () => {
      const [v, setV] = useState("cargo")
      return (
        <Segmented
          options={[{ value: "cargo", label: "Cargo" }, { value: "pessoa", label: "Pessoa" }]}
          value={v}
          onValueChange={setV}
          aria-label="Quem assina"
        />
      )
    }
    return <Demo />
  },
}

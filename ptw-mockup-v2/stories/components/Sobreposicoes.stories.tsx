import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { ChevronDownIcon, SettingsIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverHeader, PopoverTitle, PopoverDescription, PopoverTrigger } from "@/components/ui/popover"
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from "@/components/ui/collapsible"
import { Label } from "@/components/ui/label"
import { DateInput } from "@/components/registry/DateInput"

/**
 * Camadas que abrem sobre a página (`@/components/ui/*`, shadcn/Tailwind). `Popover` para um painel curto
 * ancorado (filtros); `Collapsible` para esconder/mostrar um trecho. A **gaveta lateral** fica na seção
 * **Drawer**. Importa os componentes reais: mexer nos arquivos muda o app e o Storybook juntos.
 */
const meta: Meta = {
  title: "Components/Overlays",
  tags: ["autodocs"],
  parameters: { layout: "padded" },
}
export default meta
type Story = StoryObj

export const PopoverPainel: Story = {
  name: "Popover · anchored filter",
  render: () => {
    const Demo = () => {
      const [de, setDe] = useState<string | undefined>("2026-11-01")
      const [ate, setAte] = useState<string | undefined>("2026-11-30")
      return (
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline"><SettingsIcon data-icon="inline-start" />Filtros</Button>
          </PopoverTrigger>
          {/* Campo de data estilizado do app (calendário lucide), não o input nativo. */}
          <PopoverContent align="start" className="w-80">
            <PopoverHeader>
              <PopoverTitle>Período</PopoverTitle>
              <PopoverDescription>Limite as PTs pela janela.</PopoverDescription>
            </PopoverHeader>
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="po-de">De</Label>
                <DateInput id="po-de" value={de} onChange={setDe} today="2026-11-27" />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="po-ate">Até</Label>
                <DateInput id="po-ate" value={ate} onChange={setAte} today="2026-11-27" rangeFrom={de} />
              </div>
            </div>
          </PopoverContent>
        </Popover>
      )
    }
    return <Demo />
  },
}

export const Expandir: Story = {
  name: "Collapsible · hide and show",
  render: () => (
    <Collapsible className="w-80">
      <CollapsibleTrigger asChild>
        <Button variant="ghost" className="w-full justify-between">
          Pontos de isolamento (3)
          <ChevronDownIcon className="transition-transform group-data-open:rotate-180" />
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent className="mt-2 flex flex-col gap-2 pl-3 text-sm text-muted-foreground">
        <span>Disjuntor QGBT-02</span>
        <span>Válvula VB-14</span>
        <span>Bloqueio mecânico do eixo</span>
      </CollapsibleContent>
    </Collapsible>
  ),
}

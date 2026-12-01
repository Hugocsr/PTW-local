import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { WrenchIcon } from "lucide-react"
import { Sheet, SheetTrigger, SheetContent, SheetHeader, SheetFooter, SheetTitle, SheetDescription, SheetClose } from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { PropertyList } from "@/components/shell/Page"

/**
 * **Drawer** (gaveta lateral) — o componente real é o `Sheet` (`@/components/ui/sheet`, Radix Dialog). Abre
 * sobre a página pela lateral. No app é o menu abaixo de 1024 px e as fichas laterais.
 *
 * - **Tamanhos**: `size="sm" | "md" | "lg"` (largura no desktop). **Expandir** (`expandable`) mostra um botão
 *   ao lado do fechar que alarga a gaveta e volta.
 * - **Cabeçalho**: título em destaque (`text-lg` semibold), descrição em 14px, com respiro.
 * - **Rodapé** no padrão dos diálogos: **Cancelar** na extremidade esquerda; **secundário + primário** à direita
 *   (primário na ponta direita).
 */
const meta: Meta = {
  title: "Components/Drawer",
  tags: ["autodocs"],
  parameters: { layout: "padded" },
}
export default meta
type Story = StoryObj

function DrawerDemo({ size, expandable, trigger }: { size: "sm" | "md" | "lg"; expandable?: boolean; trigger: string }) {
  const [expanded, setExpanded] = useState(false)
  return (
    <Sheet onOpenChange={(o) => { if (!o) setExpanded(false) }}>
      <SheetTrigger asChild>
        <Button variant="outline"><WrenchIcon data-icon="inline-start" />{trigger}</Button>
      </SheetTrigger>
      <SheetContent side="right" size={size} expandable={expandable} expanded={expanded} onExpandedChange={setExpanded}>
        <SheetHeader>
          <SheetTitle>Detalhes do equipamento</SheetTitle>
          <SheetDescription>Caldeira de recuperação · PE-1001</SheetDescription>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto px-4">
          <PropertyList
            items={[
              { label: "Área", value: "Linha de recuperação" },
              { label: "Tipo", value: "Caldeira" },
              { label: "PTs abertas", value: "2" },
              { label: "Situação", value: "Em operação" },
            ]}
          />
        </div>
        <SheetFooter className="flex-row items-center justify-between border-t">
          <SheetClose asChild><Button variant="ghost" size="lg">Cancelar</Button></SheetClose>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="lg">Salvar rascunho</Button>
            <Button size="lg">Confirmar</Button>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}

export const Tamanhos: Story = {
  name: "Sizes · small, medium, large",
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <DrawerDemo size="sm" trigger="Pequeno" />
      <DrawerDemo size="md" trigger="Médio" />
      <DrawerDemo size="lg" trigger="Grande" />
    </div>
  ),
}

export const Expansivel: Story = {
  name: "Expandable · button next to close",
  render: () => (
    <div className="flex items-center gap-3">
      <DrawerDemo size="md" expandable trigger="Abrir e expandir" />
    </div>
  ),
}

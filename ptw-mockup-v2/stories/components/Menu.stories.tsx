import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { PencilIcon, CopyIcon, PrinterIcon, Trash2Icon, ChevronDownIcon, FileTextIcon, FileSpreadsheetIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
} from "@/components/ui/dropdown-menu"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command"

/**
 * Menus de ação (`@/components/ui/*`, shadcn/Tailwind). Esta story importa os **componentes reais**.
 * `DropdownMenu` é o menu de ações de um botão (inclui item destrutivo, marcação, escolha única e submenu);
 * `Command` é a paleta de busca. Mexer em `dropdown-menu.tsx` ou `command.tsx` muda o app e o Storybook juntos.
 */
const meta: Meta = {
  title: "Components/Menu",
  tags: ["autodocs"],
  parameters: { layout: "padded" },
}
export default meta
type Story = StoryObj

export const Dropdown: Story = {
  name: "Dropdown · actions",
  render: () => {
    const Demo = () => {
      const [prende, setPrende] = useState(true)
      const [densidade, setDensidade] = useState("confortavel")
      return (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline">Ações<ChevronDownIcon data-icon="inline-end" /></Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-56">
            <DropdownMenuLabel>Modelo</DropdownMenuLabel>
            <DropdownMenuGroup>
              <DropdownMenuItem><PencilIcon />Editar<DropdownMenuShortcut>⌘E</DropdownMenuShortcut></DropdownMenuItem>
              <DropdownMenuItem><CopyIcon />Duplicar</DropdownMenuItem>
              <DropdownMenuSub>
                <DropdownMenuSubTrigger><PrinterIcon />Exportar</DropdownMenuSubTrigger>
                <DropdownMenuSubContent>
                  <DropdownMenuItem><FileTextIcon />PDF</DropdownMenuItem>
                  <DropdownMenuItem><FileSpreadsheetIcon />Planilha</DropdownMenuItem>
                </DropdownMenuSubContent>
              </DropdownMenuSub>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuCheckboxItem checked={prende} onCheckedChange={setPrende}>Prende o equipamento</DropdownMenuCheckboxItem>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>Densidade</DropdownMenuLabel>
            <DropdownMenuRadioGroup value={densidade} onValueChange={setDensidade}>
              <DropdownMenuRadioItem value="confortavel">Confortável</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="compacta">Compacta</DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive"><Trash2Icon />Remover</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )
    }
    return <Demo />
  },
}

export const Paleta: Story = {
  name: "Command · search palette",
  render: () => (
    <Command className="w-80 rounded-xl ring-1 ring-border shadow-elev-3">
      <CommandInput placeholder="Buscar comando ou PT" />
      <CommandList>
        <CommandEmpty>Nada encontrado.</CommandEmpty>
        <CommandGroup heading="Ações">
          <CommandItem><PencilIcon />Nova PT<CommandShortcut>⌘N</CommandShortcut></CommandItem>
          <CommandItem><PrinterIcon />Imprimir folha</CommandItem>
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup heading="Ir para">
          <CommandItem>Dashboard</CommandItem>
          <CommandItem>Quadro de PTs</CommandItem>
          <CommandItem>Auditoria</CommandItem>
        </CommandGroup>
      </CommandList>
    </Command>
  ),
}

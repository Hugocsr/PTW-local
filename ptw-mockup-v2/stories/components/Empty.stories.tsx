import type { Meta, StoryObj } from "@storybook/react-vite"
import { FactoryIcon, SearchXIcon, PlusIcon } from "lucide-react"
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle, EmptyDescription, EmptyContent } from "@/components/ui/empty"
import { Button } from "@/components/ui/button"

/**
 * **Empty** (`@/components/ui/empty`): o estado vazio das listas e tabelas. No app aparece em Ativos,
 * Grupos, Usuários, Perfis, Modelos, Auditoria e no DataTable quando não há registros, sempre alinhado
 * à esquerda (nunca centralizado) num cartão com borda tracejada.
 */
const meta: Meta = {
  title: "Components/Empty",
  tags: ["autodocs"],
  parameters: { layout: "padded" },
}
export default meta
type Story = StoryObj

export const ComAcao: Story = {
  name: "Lista sem registros",
  render: () => (
    <div className="max-w-xl">
      <Empty className="rounded-lg border bg-card py-12">
        <EmptyHeader>
          <EmptyMedia variant="icon"><FactoryIcon /></EmptyMedia>
          <EmptyTitle>Nenhum ativo cadastrado</EmptyTitle>
          <EmptyDescription>Cadastre a primeira planta para começar a montar a árvore.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button><PlusIcon data-icon="inline-start" />Nova planta</Button>
        </EmptyContent>
      </Empty>
    </div>
  ),
}

export const SemResultado: Story = {
  name: "Busca sem resultado",
  render: () => (
    <div className="max-w-xl">
      <Empty className="rounded-lg border bg-card py-12">
        <EmptyHeader>
          <EmptyMedia variant="icon"><SearchXIcon /></EmptyMedia>
          <EmptyTitle>Nada encontrado</EmptyTitle>
          <EmptyDescription>Nenhum equipamento corresponde a “caldeira 9”. Ajuste a busca ou os filtros.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    </div>
  ),
}

import type { Meta, StoryObj } from "@storybook/react-vite"
import { FileTextIcon, InboxIcon, SearchXIcon, UsersIcon } from "lucide-react"
import { EmptyState } from "@/components/shell/EmptyState"
import { Button } from "@/components/ui/button"

/**
 * Empty state (`@/components/shell/EmptyState`): o modelo único de estado vazio da aplicação. Esta story
 * importa o **componente real**: mexer em `EmptyState.tsx` muda o app e o Storybook juntos.
 *
 * **Regra do DS:** sempre ícone + título + subtítulo, **centralizados**, com uma ação opcional abaixo.
 * É o mesmo componente em três situações: busca/filtro sem resultado, tela ainda sem dados e painel vazio.
 * O frame da página continua encostado à esquerda; só o conteúdo vazio é centralizado.
 *
 * - **Ícone**: chip quadrado de 32px (variante `icon` de `EmptyMedia`), ícone de 16px.
 * - **Título**: 14px medium. **Subtítulo**: 14px muted. **Ação**: botão (altura de campo, 44/36).
 */
const meta: Meta<typeof EmptyState> = {
  title: "Components/EmptyState",
  component: EmptyState,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
}
export default meta
type Story = StoryObj<typeof EmptyState>

/** Busca/filtro sem resultado: o caso mais comum numa tabela. Traz a ação "Limpar filtros". */
export const SemResultado: Story = {
  name: "Busca sem resultado",
  render: () => (
    <div className="rounded-xl border">
      <EmptyState
        icon={SearchXIcon}
        title="Nenhum resultado"
        description="Nada corresponde à busca e aos filtros agora."
        action={<Button variant="outline" className="h-11 w-fit bg-surface-row md:h-9">Limpar filtros</Button>}
      />
    </div>
  ),
}

/** Tela ainda sem dados: nada foi criado. A ação leva à criação. */
export const SemDados: Story = {
  name: "Sem dados ainda",
  render: () => (
    <div className="rounded-xl border">
      <EmptyState
        icon={FileTextIcon}
        title="Nenhum modelo ainda"
        description="Crie o primeiro modelo de PT ou importe um formulário existente."
        action={<Button className="h-11 w-fit md:h-9">Novo modelo</Button>}
      />
    </div>
  ),
}

/** Sem ação: só ícone, título e subtítulo. */
export const Simples: Story = {
  name: "Só texto (sem ação)",
  render: () => (
    <div className="rounded-xl border">
      <EmptyState icon={InboxIcon} title="Nada por aqui ainda" description="O que for criado aparece nesta lista." />
    </div>
  ),
}

/** Painel menor (ex.: equipe vazia dentro de um cartão). */
export const Painel: Story = {
  name: "Painel vazio",
  render: () => (
    <div className="max-w-sm rounded-xl border">
      <EmptyState icon={UsersIcon} title="Ninguém na equipe" description="Adicione as pessoas que vão executar o trabalho." />
    </div>
  ),
}

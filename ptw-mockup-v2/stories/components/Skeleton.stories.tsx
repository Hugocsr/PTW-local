import type { Meta, StoryObj } from "@storybook/react-vite"
import { Skeleton } from "@/components/ui/skeleton"

/**
 * Placeholder de carregamento (`@/components/ui/skeleton`): espelha o layout real com um pulso suave,
 * parado sob "reduzir movimento". `delayed` segura 250 ms, para uma resposta rápida não piscar o skeleton.
 */
const meta: Meta<typeof Skeleton> = {
  title: "Components/Skeleton",
  component: Skeleton,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
}
export default meta
type Story = StoryObj<typeof Skeleton>

export const Playground: Story = {
  args: { className: "h-4 w-48" },
}

/** Esqueleto de um cartão: título, duas linhas e um rodapé, no ritmo do conteúdo real. */
export const Cartao: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div className="flex w-80 flex-col gap-3 rounded-lg border bg-card p-4">
      <Skeleton className="h-5 w-40" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-5/6" />
      <div className="flex gap-2 pt-1">
        <Skeleton className="h-8 w-20" />
        <Skeleton className="h-8 w-20" />
      </div>
    </div>
  ),
}

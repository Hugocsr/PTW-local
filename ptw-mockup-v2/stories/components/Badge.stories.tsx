import type { Meta, StoryObj } from "@storybook/react-vite"
import { Badge } from "@/components/ui/badge"

const VARIANTS = ["default", "secondary", "destructive", "outline", "ghost", "link"] as const

/**
 * Badge do DS (`@/components/ui/badge`): pílula neutra para rótulos e contagens. Para **estado da PT**
 * use o `StatusBadge` (Componentes → Status), que carrega a cor de estado e o ícone.
 */
const meta: Meta<typeof Badge> = {
  title: "Components/Badge",
  component: Badge,
  tags: ["autodocs"],
  args: { children: "Badge", variant: "default" },
  argTypes: { variant: { control: "select", options: VARIANTS } },
  parameters: { layout: "centered" },
}
export default meta
type Story = StoryObj<typeof Badge>

export const Playground: Story = {}

export const Variantes: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      {VARIANTS.map((v) => <Badge key={v} variant={v}>{v}</Badge>)}
    </div>
  ),
}

import type { Meta, StoryObj } from "@storybook/react-vite"
import { Progress } from "@/components/ui/progress"

/**
 * Barra de progresso do DS (`@/components/ui/progress`): trilho `muted`, preenchimento na cor de marca.
 * Para conclusão (ex.: itens respondidos de uma PT). Nunca carrega cor de estado: é progresso, não aprovação.
 */
const meta: Meta<typeof Progress> = {
  title: "Components/Progress",
  component: Progress,
  tags: ["autodocs"],
  args: { value: 60, label: "Itens respondidos" },
  argTypes: { value: { control: { type: "range", min: 0, max: 100, step: 1 } } },
  parameters: { layout: "padded" },
  render: (args) => (
    <div className="w-80">
      <Progress {...args} />
    </div>
  ),
}
export default meta
type Story = StoryObj<typeof Progress>

export const Playground: Story = {}

export const Escala: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div className="flex w-80 flex-col gap-4">
      {[0, 25, 50, 75, 100].map((v) => (
        <div key={v} className="flex items-center gap-3">
          <Progress value={v} label={`${v} por cento`} />
          <span className="w-10 text-right type-meta">{v}%</span>
        </div>
      ))}
    </div>
  ),
}

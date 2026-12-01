import type { Meta, StoryObj } from "@storybook/react-vite"
import { CircleCheckIcon, ClockIcon, TriangleAlertIcon, OctagonXIcon, CircleDashedIcon, type LucideIcon } from "lucide-react"
import { StatusBadge, TONE_BLOCK } from "@/components/shell/Status"
import type { StatusTone } from "@/lib/tone"

/**
 * Cor de estado do DS (`@/components/shell/Status`, regra em DESIGN.md). Um tom por significado,
 * **nunca só cor**: sempre com ícone ou palavra. As cores de estado são fixas (não entram no tema).
 */
const TONES: { tone: StatusTone; icon: LucideIcon; label: string; meaning: string }[] = [
  { tone: "ok", icon: CircleCheckIcon, label: "Em uso", meaning: "concluído, assinado, liberado, em uso" },
  { tone: "pending", icon: ClockIcon, label: "Sua vez", meaning: "ação com você / em andamento" },
  { tone: "attention", icon: TriangleAlertIcon, label: "Revisar", meaning: "precisa de revisão ou vence em breve" },
  { tone: "stop", icon: OctagonXIcon, label: "Parada", meaning: "falhou, bloqueado, parado" },
  { tone: "neutral", icon: CircleDashedIcon, label: "Aguardando", meaning: "aguardando outra pessoa, sem destaque" },
]

const meta: Meta<typeof StatusBadge> = {
  title: "Components/Status",
  component: StatusBadge,
  tags: ["autodocs"],
  args: { tone: "ok", children: "Em uso" },
  argTypes: { tone: { control: "select", options: TONES.map((t) => t.tone) } },
  parameters: { layout: "centered" },
}
export default meta
type Story = StoryObj<typeof StatusBadge>

export const Playground: Story = {}

export const Tons: Story = {
  name: "Tones (StatusBadge)",
  parameters: { controls: { disable: true } },
  render: () => (
    <div className="flex flex-col gap-3">
      {TONES.map((t) => (
        <div key={t.tone} className="flex items-center gap-3">
          <span className="w-28"><StatusBadge tone={t.tone} icon={t.icon}>{t.label}</StatusBadge></span>
          <span className="type-meta">{t.meaning}</span>
        </div>
      ))}
    </div>
  ),
}

export const Blocos: Story = {
  name: "Blocks / banners",
  parameters: { controls: { disable: true } },
  render: () => (
    <div className="flex max-w-md flex-col gap-3">
      {TONES.map((t) => (
        <div key={t.tone} className={`flex items-center gap-2 rounded-lg border p-3 ${TONE_BLOCK[t.tone]}`}>
          <t.icon className="size-4 shrink-0" aria-hidden />
          <span className="type-section">{t.label}</span>
          <span className="text-xs">{t.meaning}</span>
        </div>
      ))}
    </div>
  ),
}

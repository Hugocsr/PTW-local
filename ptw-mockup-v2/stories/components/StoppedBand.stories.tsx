import type { Meta, StoryObj } from "@storybook/react-vite"
import { StoppedBand } from "@/components/work/StoppedBand"

/**
 * Faixa "Trabalho parado" (`StoppedBand`, `@/components/work/StoppedBand`): primeira coisa da página da PT parada,
 * de ponta a ponta, vermelha, com ícone e palavra (nunca só cor). Diz o motivo e a hora; a data entra quando a
 * parada foi em outro dia. Só aparece com o servidor no ar (sem servidor o estado não é confirmado).
 */
const meta: Meta<typeof StoppedBand> = { title: "Componentes/StoppedBand", component: StoppedBand, tags: ["autodocs"], decorators: [(S) => <div className="p-4 md:p-6"><S /></div>] }
export default meta
type Story = StoryObj<typeof StoppedBand>

export const Hoje: Story = { args: { today: "2026-12-04", permit: { holdReason: "Vazamento de vapor na linha 3", holdAt: "2026-12-04T13:42:10.000Z" } } }
export const OutroDia: Story = { name: "Outro dia", args: { today: "2026-12-04", permit: { holdReason: "Chuva forte no pátio", holdAt: "2026-12-02T20:05:00.000Z" } } }
export const SemMotivo: Story = { name: "Suspensa, sem motivo", args: { today: "2026-12-04", permit: { holdReason: null, holdAt: null } } }

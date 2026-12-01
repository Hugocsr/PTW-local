import type { Meta, StoryObj } from "@storybook/react-vite"
import { CircleAlertIcon, TriangleAlertIcon, InfoIcon, CircleCheckIcon } from "lucide-react"
import { Alert, AlertTitle, AlertDescription, AlertAction } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { TONE_BLOCK } from "@/components/shell/Status"

/**
 * **Alert** (`@/components/ui/alert`): aviso fixo dentro da página (não é o toast efêmero). No app ele
 * carrega a cor de estado pela classe `TONE_BLOCK[...]` (DESIGN.md · Cor de estado), nunca só cor:
 * sempre com ícone e palavra. Aparece no Login, no feedback de um ato e na Nova PT.
 */
const meta: Meta = {
  title: "Components/Alert",
  tags: ["autodocs"],
  parameters: { layout: "padded" },
}
export default meta
type Story = StoryObj

const TONES = [
  { tone: "stop", icon: CircleAlertIcon, title: "Não foi possível assinar", body: "A conta que assina está vencida. Renove o cadastro para continuar." },
  { tone: "attention", icon: TriangleAlertIcon, title: "Janela vence em breve", body: "Esta PT expira em 40 minutos. Prorrogue ou encerre antes do fim." },
  { tone: "pending", icon: InfoIcon, title: "Servidor fora do ar", body: "Assinar, entregar e retomar voltam com o servidor. Parar continua disponível." },
  { tone: "ok", icon: CircleCheckIcon, title: "Rascunho salvo", body: "As respostas desta etapa foram guardadas." },
] as const

export const Tons: Story = {
  name: "Tons (cor de estado)",
  render: () => (
    <div className="flex max-w-xl flex-col gap-3">
      {TONES.map((t) => (
        <Alert key={t.tone} className={TONE_BLOCK[t.tone]}>
          <t.icon aria-hidden />
          <AlertTitle>{t.title}</AlertTitle>
          <AlertDescription>{t.body}</AlertDescription>
        </Alert>
      ))}
    </div>
  ),
}

export const ComAcao: Story = {
  name: "Com ação",
  render: () => (
    <div className="max-w-xl">
      <Alert className={TONE_BLOCK.attention}>
        <TriangleAlertIcon aria-hidden />
        <AlertTitle>Cargo vencido</AlertTitle>
        <AlertDescription>Uma concessão de cargo venceu. Revise para manter as assinaturas.</AlertDescription>
        <AlertAction><Button size="sm" variant="outline">Revisar</Button></AlertAction>
      </Alert>
    </div>
  ),
}

export const SemIcone: Story = {
  name: "Neutro, sem ícone",
  render: () => (
    <div className="max-w-xl">
      <Alert>
        <AlertTitle>Observação</AlertTitle>
        <AlertDescription>Um aviso neutro, sem tom de estado, quando não há severidade a comunicar.</AlertDescription>
      </Alert>
    </div>
  ),
}

import type { Meta, StoryObj } from "@storybook/react-vite"
import { TurnCard } from "@/components/shell/TurnCard"

/**
 * "Agora / Depois" (`TurnCard`, `@/components/shell/TurnCard`): no painel da PT, logo abaixo do estado, diz quem
 * age agora e em qual etapa, e qual etapa vem depois. Nomes só no "Agora" (qualquer um deles pode assinar; até
 * três e "e mais N"); no "Depois", só o cargo. Azul quando é você, vermelho quando ninguém pode, cinza nos demais.
 */
const meta: Meta<typeof TurnCard> = { title: "Shell/TurnCard", component: TurnCard, tags: ["autodocs"], decorators: [(S) => <div className="max-w-sm"><S /></div>] }
export default meta
type Story = StoryObj<typeof TurnCard>

const who = [{ id: "c", name: "Carla Dias" }, { id: "b", name: "Bruno Reis" }, { id: "d", name: "Davi Melo" }, { id: "e", name: "Eva Prado" }]

export const OutraPessoa: Story = { name: "Vez de outra pessoa", args: { meId: "x", now: { stageId: "e", stage: "Emissão", action: "Assina", role: "Emitente", who, nobody: null }, then: { stageId: "a", stage: "Aceite no campo", role: "Executante" } } }
export const SuaVez: Story = { name: "Sua vez", args: { meId: "c", now: { stageId: "e", stage: "Emissão", action: "Assina", role: "Emitente", who, nobody: null }, then: { stageId: "a", stage: "Aceite no campo", role: "Executante" } } }
export const Ninguem: Story = { name: "Ninguém pode assinar", args: { meId: "x", now: { stageId: "e", stage: "Emissão", action: "Assina", role: "Emitente", who: [], nobody: "Ninguém pode assinar agora: conta vencida." }, then: null } }
export const SemServidor: Story = { name: "Sem servidor", args: { meId: "c", serverDown: true, now: { stageId: "e", stage: "Emissão", action: "Assina", role: "Emitente", who, nobody: null }, then: { stageId: "a", stage: "Aceite no campo", role: "Executante" } } }

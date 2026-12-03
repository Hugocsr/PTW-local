import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { NumberInput } from "@/components/registry/NumberInput"

/**
 * NumberInput do DS (`@/components/registry/NumberInput`). O número tal como se lê: "18" é 18, "20,9" é 20,9
 * (vírgula ou ponto separa as casas). Enquanto digita, o texto é rascunho; salva assim que vira um número
 * válido e deixa quando é recusado (casas demais, vírgula num inteiro, menos sem `negative`), dizendo o
 * porquê embaixo. Ao sair, mostra o número com separador de milhar e casas fixas. Vazio = sem resposta.
 *
 * **Com `step`** vira o campo de número com **setas** (incrementadores): além de digitar, dá para usar as
 * setas no campo ou ↑/↓ no teclado. A altura é a do próprio InputGroup do DS (40px, o Input padrão), então
 * fica lado a lado com o *Segmented* tamanho `sm` (ver "Prazo máximo da janela"). Esta story importa o
 * **componente real** usado no app.
 */
const meta: Meta<typeof NumberInput> = {
  title: "Components/NumberInput",
  component: NumberInput,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
}
export default meta
type Story = StoryObj<typeof NumberInput>

export const Padrao: Story = {
  name: "Default · typed",
  render: () => {
    const Demo = () => {
      const [v, setV] = useState<number | undefined>(12)
      return <NumberInput value={v} onChange={setV} decimals={0} label="Quantidade" className="w-40" />
    }
    return <Demo />
  },
}

export const ComUnidade: Story = {
  name: "With unit · decimals",
  render: () => {
    const Demo = () => {
      const [v, setV] = useState<number | undefined>(20.9)
      return <NumberInput value={v} onChange={setV} decimals={1} unit="bar" label="Pressão" className="w-40" />
    }
    return <Demo />
  },
}

/**
 * A variante com setas (`step`): o número documentado do DS. Digite, use as setas do campo ou ↑/↓ no teclado.
 * Os incrementadores ocupam a altura cheia do campo, recortados no raio e separados por borda.
 */
export const ComSetas: Story = {
  name: "With steppers",
  render: () => {
    const Demo = () => {
      const [v, setV] = useState<number | undefined>(2)
      return <NumberInput value={v} onChange={setV} decimals={0} step={1} label="Número de pessoas" className="w-40" />
    }
    return <Demo />
  },
}

/**
 * Com setas e unidade, como no "Prazo máximo da janela": a unidade fica antes das setas, dentro do campo.
 */
export const ComSetasUnidade: Story = {
  name: "With steppers · unit",
  render: () => {
    const Demo = () => {
      const [v, setV] = useState<number | undefined>(8)
      return <NumberInput value={v} onChange={setV} decimals={0} step={1} unit="h" label="Horas" className="w-44" />
    }
    return <Demo />
  },
}

/**
 * Com `negative`, um botão ± troca o sinal (teclado de celular não tem menos).
 */
export const Negativo: Story = {
  name: "Negative · sign button",
  render: () => {
    const Demo = () => {
      const [v, setV] = useState<number | undefined>(-3.5)
      return <NumberInput value={v} onChange={setV} decimals={1} negative unit="°C" label="Temperatura" className="w-48" />
    }
    return <Demo />
  },
}

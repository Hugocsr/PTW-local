import type { Meta, StoryObj } from "@storybook/react-vite"
import { Fragment, useState } from "react"
import { TooltipProvider } from "@/components/ui/tooltip"
import { MandatoryStage } from "@/components/registry/MandatoryStage"
import { RailLine, StageChip, StageLockCorner, StageNumber } from "@/components/registry/StageChip"

/**
 * Trilho de etapas do modelo de PT (aba Etapas, `@/components/registry/StageChip`). Um cartão por etapa,
 * com largura fixa: "ETAPA N", o nome e uma linha curta. O selecionado fica com borda e fundo da marca.
 *
 * A **etapa 1 · Escopo** é fixa: o mesmo cartão, com o cadeado no canto (aparece ao passar o
 * mouse ou focar) e sem "+" antes dela nem lixeira. As etapas guardadas seguem a partir da 2, igual à PT.
 * Entre cartões, a linha simples (`RailLine`) marca onde não se pode inserir etapa.
 *
 * Esta story importa os componentes reais do editor: muda aqui e muda no app.
 */
const meta: Meta<typeof StageChip> = {
  title: "Components/StageRail",
  component: StageChip,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  decorators: [(Story) => <TooltipProvider><Story /></TooltipProvider>],
}
export default meta
type Story = StoryObj<typeof StageChip>

const STAGES = [
  { name: "Solicitação", meta: "2 itens · 1 ass." },
  { name: "Bloqueio", meta: "2 itens · 1 ass." },
  { name: "Emissão", meta: "0 itens · 1 ass." },
]

/** O trilho com a etapa fixa e três etapas; clique para trocar a selecionada. */
export const Trilho: Story = {
  parameters: { controls: { disable: true } },
  render: function Render() {
    const [on, setOn] = useState(0)
    return (
      <ol className="flex min-w-max items-stretch">
        <StageChip n={1} name="Escopo" meta="Contexto da execução" on={on === 0} onClick={() => setOn(0)} corner={<StageLockCorner />} />
        {STAGES.map((st, i) => (
          <Fragment key={st.name}>
            <RailLine />
            <StageChip n={i + 2} name={st.name} meta={st.meta} on={on === i + 1} onClick={() => setOn(i + 1)} corner={<StageLockCorner />} />
          </Fragment>
        ))}
      </ol>
    )
  },
}

/** Cabeçalho da etapa aberta: o número, o nome e o selo "Obrigatória" com o ⓘ do porquê. */
export const CabecalhoDaEtapaFixa: Story = {
  name: "Cabeçalho da etapa fixa",
  parameters: { controls: { disable: true } },
  render: () => (
    <header className="flex min-h-11 max-w-3xl flex-wrap items-center gap-2">
      <StageNumber n={1} />
      <h3 className="type-stage">Escopo</h3>
      <MandatoryStage kind="dados" name="Escopo" className="max-sm:w-full sm:ml-auto" />
    </header>
  ),
}

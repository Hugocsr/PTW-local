import type { Meta, StoryObj } from "@storybook/react-vite"
import { Fragment, useState } from "react"
import { TooltipProvider } from "@/components/ui/tooltip"
import { MandatoryStage } from "@/components/registry/MandatoryStage"
import { RailLine, RailProgress, StageChip, StageLockCorner, StageNumber } from "@/components/registry/StageChip"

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

/**
 * O trilho de uma PT (Nova PT e página da PT): cada etapa diz o estado em palavras e ícone, nunca só cor.
 * Concluída leva ✓ verde; "Não feita" leva o traço; a futura fica apagada; tracejada é a que ainda não abre
 * (o Escopo precisa estar completo antes).
 */
export const TrilhoDaPT: Story = {
  name: "Trilho da PT (estados)",
  parameters: { controls: { disable: true } },
  render: function Render() {
    const [on, setOn] = useState(2)
    const chips = [
      { name: "Escopo", meta: "Concluída", status: "feita" as const },
      { name: "Solicitação", meta: "Concluída", status: "feita" as const },
      { name: "Emissão", meta: "Sua vez", status: "atual" as const },
      { name: "Bloqueio", meta: "Não feita", status: "pulada" as const },
      { name: "Aceite da área", meta: "Ainda não chegou", status: "futura" as const },
    ]
    return (
      <ol className="flex min-w-max items-stretch">
        {chips.map((c, i) => (
          <Fragment key={c.name}>
            {i > 0 && <RailLine done={c.status === "feita" && chips[i - 1].status === "feita"} />}
            <StageChip n={i + 1} name={c.name} meta={c.meta} status={c.status} on={on === i} onClick={() => setOn(i)} />
          </Fragment>
        ))}
      </ol>
    )
  },
}

/** Escopo ainda incompleto: as etapas seguintes aparecem, tracejadas, e não abrem. */
export const TrilhoBloqueado: Story = {
  name: "Trilho da PT com o Escopo incompleto",
  parameters: { controls: { disable: true } },
  render: () => (
    <ol className="flex min-w-max items-stretch">
      <StageChip n={1} name="Escopo" meta="Em preenchimento" status="atual" on onClick={() => {}} />
      <RailLine />
      <StageChip n={2} name="Solicitação" meta="Conclua o Escopo" status="futura" disabled on={false} onClick={() => {}} />
      <RailLine />
      <StageChip n={3} name="Emissão" meta="Conclua o Escopo" status="futura" disabled on={false} onClick={() => {}} />
    </ol>
  ),
}

/** Acima do trilho da PT: em que etapa ela está, de quantas, e quantas já foram concluídas. */
export const Progresso: Story = {
  name: "Progresso do trilho",
  render: () => <div className="flex flex-col gap-3">
    <RailProgress n={3} total={6} done={2} current="Emissão" />
    <RailProgress n={1} total={6} done={0} current="Escopo" />
    <RailProgress n={6} total={6} done={6} />
  </div>,
}

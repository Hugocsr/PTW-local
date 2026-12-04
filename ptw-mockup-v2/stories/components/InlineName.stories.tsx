import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState, type ComponentProps, type ReactNode } from "react"
import { TooltipProvider } from "@/components/ui/tooltip"
import { InlineName } from "@/components/registry/FormEditor/shared"

/**
 * InlineName do DS (`@/components/registry/FormEditor/shared`). Nome editável na própria página, no estilo
 * Notion: em repouso é texto limpo com um lápis fraquinho a 16px do nome, só para dizer que dá para editar.
 * Salva ao Enter ou ao sair do campo (herda o `DeferredText`: um evento de auditoria por nome, não por tecla); **Esc
 * cancela** e volta ao texto de antes. O lápis fica sempre visível em cinza discreto, tem tooltip com a ação
 * (`editLabel`, ex.: "Editar descrição") e, como clicar no texto, começa a edição.
 *
 * **Três estados visuais distintos**, para a pessoa sempre saber onde está:
 * - **Repouso:** texto + lápis discreto, sem caixa.
 * - **Hover** (passe o mouse): caixa de borda e fundo **cinza** suaves; o lápis acende, cresce e desliza.
 * - **Foco / editando** (clicou para digitar): caixa de borda e halo **azuis** (anel `ring` da marca) e o lápis
 *   some. O azul deixa claro que passou do "dá para editar" para "estou editando".
 *
 * A caixa (hover e foco) abraça o campo **e** a área do lápis juntos; o input por dentro é transparente e sem
 * borda. É o **componente único** desse padrão: muda aqui e muda em todo lugar que o usa (título de etapa e de
 * seção no editor de Fluxo, e o "O que a pessoa assina" da assinatura). Esta story importa o componente real.
 */
const meta: Meta<typeof InlineName> = {
  title: "Components/InlineName",
  component: InlineName,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  decorators: [(Story) => <TooltipProvider><Story /></TooltipProvider>],
}
export default meta
type Story = StoryObj<typeof InlineName>

/** Fio de estado: o InlineName salva por `onCommit`; aqui o valor volta para o próprio campo. */
function Campo({ inicial = "Solicitação", editLabel = "Editar nome", ...rest }: { inicial?: string; editLabel?: string } & Omit<ComponentProps<typeof InlineName>, "value" | "onCommit" | "editLabel">) {
  const [v, setV] = useState(inicial)
  return <InlineName value={v} onCommit={setV} editLabel={editLabel} {...rest} />
}

/** Mostra um estado com uma etiqueta acima, para o catálogo de situações. */
function Estado({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="type-label text-muted-foreground">{label}</span>
      {children}
    </div>
  )
}

export const Playground: Story = {
  name: "Interativo",
  render: () => <Campo aria-label="Nome" inputClassName="type-stage!" />,
}

/**
 * As situações lado a lado. **Hover** e **foco** são de interação: passe o mouse por cima para ver a caixa
 * cinza; clique em "Editando" (abre já focado) para ver a borda azul. O lápis some durante a edição.
 */
export const Estados: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div className="flex max-w-md flex-col gap-6">
      <Estado label="Repouso (texto + lápis)"><Campo inicial="Solicitação" aria-label="Nome" inputClassName="type-stage!" /></Estado>
      <Estado label="Editando (clicou: borda azul, lápis some)"><Campo inicial="Solicitação" aria-label="Nome" autoFocus inputClassName="type-stage!" /></Estado>
      <Estado label="Vazio (placeholder)"><Campo inicial="" placeholder="Título da seção" aria-label="Título da seção" /></Estado>
      <Estado label="Inválido (aria-invalid: precisa de um nome)"><Campo inicial="" notEmpty placeholder="Título da seção" aria-label="Título da seção" aria-invalid /></Estado>
      <Estado label="Nome longo (cresce até o limite e trunca)">
        <div className="max-w-[14rem]"><Campo inicial="Aceite da área depois do serviço concluído" aria-label="Nome" /></div>
      </Estado>
    </div>
  ),
}

/**
 * Os três lugares reais onde o mesmo componente aparece, com a tipografia de cada um (`inputClassName`).
 * Qualquer ajuste no InlineName reflete nos três.
 */
export const Contextos: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div className="flex max-w-md flex-col gap-6">
      <Estado label="Título de etapa (type-stage)"><Campo inicial="Solicitação" aria-label="Nome da etapa" inputClassName="type-stage!" /></Estado>
      <Estado label="Título de seção (padrão)"><Campo inicial="Serviço" aria-label="Título da seção" /></Estado>
      <Estado label="O que a pessoa assina (font-medium)"><Campo inicial="Autoriza o trabalho" placeholder="O que a pessoa assina (ex.: Autoriza o trabalho)" aria-label="O que a pessoa assina" inputClassName="font-medium" /></Estado>
    </div>
  ),
}

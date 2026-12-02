import type { Meta, StoryObj } from "@storybook/react-vite"

/**
 * Barras de rolagem do DS (`src/index.css`). Finas (10px), discretas (polegar cinza-ardósia translúcido),
 * iguais nos dois eixos, claras e escuras. Sem `scrollbar-gutter: stable` (reservar espaço duas vezes
 * deslocava a tela ao abrir menu/diálogo). A utilitária `no-scrollbar` esconde a barra quando ela
 * atrapalha (ex.: faixa de abas que rola de lado), mantendo a rolagem.
 */
const meta: Meta = { title: "Foundations/Scroll", parameters: { layout: "fullscreen" } }
export default meta
type Story = StoryObj

export const Scroll: Story = {
  name: "Scroll",
  render: () => (
    <div className="flex max-w-4xl flex-col gap-10 p-6">
      <section className="flex flex-col gap-3">
        <h3 className="type-heading">Vertical</h3>
        <p className="type-meta">Barra fina à direita; o polegar escurece no hover.</p>
        <div className="h-48 max-w-md overflow-y-auto rounded-lg border border-border p-4">
          <div className="flex flex-col gap-2">
            {Array.from({ length: 20 }, (_, i) => (
              <div key={i} className="rounded-md bg-muted px-3 py-2 type-body">Linha {i + 1}</div>
            ))}
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h3 className="type-heading">Horizontal</h3>
        <p className="type-meta">Mesma barra fina embaixo, quando o conteúdo passa da largura.</p>
        <div className="max-w-md overflow-x-auto rounded-lg border border-border p-4">
          <div className="flex w-max gap-3">
            {Array.from({ length: 12 }, (_, i) => (
              <div key={i} className="flex size-24 shrink-0 items-center justify-center rounded-md bg-muted type-body">
                {i + 1}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h3 className="type-heading">Sem barra (<code className="type-data">no-scrollbar</code>)</h3>
        <p className="type-meta">Rola do mesmo jeito; a barra fica escondida. Para faixas que rolam de lado.</p>
        <div className="no-scrollbar max-w-md overflow-x-auto rounded-lg border border-border p-4">
          <div className="flex w-max gap-3">
            {Array.from({ length: 12 }, (_, i) => (
              <div key={i} className="flex h-10 shrink-0 items-center rounded-md bg-primary-soft px-4 type-body text-primary">
                Aba {i + 1}
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  ),
}

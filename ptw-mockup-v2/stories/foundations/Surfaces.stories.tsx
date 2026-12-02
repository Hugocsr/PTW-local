import type { Meta, StoryObj } from "@storybook/react-vite"

/** Elevação e movimento do DS (`src/index.css`). Os raios têm página própria (Foundations/Radius). */
const ELEV = [
  { cls: "shadow-elev-1", use: "Linha/aro de 1px (separa sem sombra)" },
  { cls: "shadow-elev-2", use: "Cartões e campos" },
  { cls: "shadow-elev-3", use: "Popover, menu, diálogo" },
  { cls: "shadow-elev-4", use: "Camada modal sobre fundo escuro" },
]
const MOTION = [
  { cls: "motion-press", dur: "90ms", use: "Resposta ao toque (translate-y)" },
  { cls: "motion-fast", dur: "150ms", use: "Hover, foco, troca de cor" },
  { cls: "motion-base", dur: "240ms", use: "Abrir/fechar, expandir" },
  { cls: "motion-slow", dur: "400ms", use: "Entradas maiores, folhas" },
]

const meta: Meta = { title: "Foundations/Elevation & motion", parameters: { layout: "fullscreen" } }
export default meta
type Story = StoryObj

export const Superficies: Story = {
  name: "Elevation · motion",
  render: () => (
    <div className="flex flex-col gap-10 p-6">
      <section className="flex flex-col gap-4">
        <h3 className="type-heading">Elevação</h3>
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
          {ELEV.map((e) => (
            <div key={e.cls} className="flex flex-col items-center gap-2">
              <div className={`size-20 rounded-lg bg-card ${e.cls}`} />
              <code className="type-data">{e.cls}</code>
              <span className="type-meta text-center">{e.use}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <h3 className="type-heading">Movimento</h3>
        <p className="type-meta">Passe o mouse em cada quadro: a transição usa a duração do token (ease padrão).</p>
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
          {MOTION.map((m) => (
            <div key={m.cls} className="flex flex-col items-center gap-2">
              <div className={`size-20 rounded-lg bg-primary ${m.cls} hover:scale-90`} />
              <code className="type-data">{m.cls}</code>
              <span className="type-meta">{m.dur}</span>
              <span className="type-meta text-center opacity-70">{m.use}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  ),
}

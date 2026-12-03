import type { Meta, StoryObj } from "@storybook/react-vite"

/**
 * Ritmo de espaçamento do DS (escala de 4px do Tailwind, usada em `gap-*`, `p-*`, `m-*`).
 * A regra é dar respiro: usar sempre a mesma distância para a mesma relação, nunca colar.
 */
const STEPS = [
  { px: 4, cls: "gap-1 / p-1", use: "Ajuste fino (ícone ↔ texto curto)" },
  { px: 8, cls: "gap-2 / p-2", use: "Rótulo → campo (padrão do DS); ícone → texto" },
  { px: 12, cls: "gap-3 / p-3", use: "Itens próximos numa linha" },
  { px: 16, cls: "gap-4 / p-4", use: "Respiro entre grupos; título de grupo → conteúdo" },
  { px: 24, cls: "gap-6 / p-6", use: "Respiro entre seções" },
  { px: 32, cls: "gap-8 / p-8", use: "Padding de cartão (card)" },
  { px: 40, cls: "gap-10", use: "Separação grande entre blocos" },
  { px: 48, cls: "gap-12", use: "Blocos maiores de página" },
]

const meta: Meta = { title: "Foundations/Spacing", parameters: { layout: "fullscreen" } }
export default meta
type Story = StoryObj

export const Espacamento: Story = {
  name: "Espaçamento",
  render: () => (
    <div className="flex max-w-3xl flex-col gap-10 p-6">
      <section className="flex flex-col gap-4">
        <h3 className="type-heading">Escala</h3>
        <p className="type-meta max-w-prose">
          Base de 4px. Cada degrau é um token do Tailwind (<code className="type-data">gap-2</code>,
          {" "}<code className="type-data">p-4</code>). Mesma relação, mesma distância: isso é o respiro.
        </p>
        <div className="flex flex-col gap-3">
          {STEPS.map((s) => (
            <div key={s.px} className="flex items-center gap-4">
              <span className="w-12 shrink-0 text-right type-section tabular-nums">{s.px}</span>
              <span className="type-meta text-muted-foreground">px</span>
              <div className="h-5 rounded-sm bg-primary-soft" style={{ width: `${s.px}px` }} />
              <code className="w-28 shrink-0 type-data text-muted-foreground">{s.cls}</code>
              <span className="min-w-0 type-meta">{s.use}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <h3 className="type-heading">Aplicado</h3>
        <div className="grid gap-6 sm:grid-cols-2">
          {/* Campo: rótulo → campo com 8px (gap-2). */}
          <div className="rounded-lg border border-border p-8">
            <p className="mb-4 type-meta text-muted-foreground">Cartão: padding de 32px (p-8)</p>
            <div className="flex flex-col gap-2">
              <span className="type-field">Rótulo do campo</span>
              <div className="min-h-9 rounded-md border border-input bg-surface-row px-3 py-2 type-body text-muted-foreground">
                campo (8px abaixo do rótulo)
              </div>
            </div>
          </div>
          {/* Grupo: título → conteúdo com 16px (gap-4). */}
          <div className="rounded-lg border border-border p-8">
            <p className="mb-4 type-meta text-muted-foreground">Grupo: título → conteúdo com 16px</p>
            <div className="flex flex-col gap-4">
              <span className="type-subtitle">Título do grupo</span>
              <div className="flex flex-col gap-2">
                <div className="h-8 rounded-md bg-muted" />
                <div className="h-8 rounded-md bg-muted" />
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  ),
}

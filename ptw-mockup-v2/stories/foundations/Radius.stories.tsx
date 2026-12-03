import type { Meta, StoryObj } from "@storybook/react-vite"

/**
 * Escala de raios do DS (`src/index.css`, base `--radius: 8px`). Cada raio tem um papel: quanto maior a
 * superfície, maior o arredondamento. Use o token pela utilitária do Tailwind (`rounded-md`, `rounded-lg`).
 */
const RADII = [
  { token: "--radius-sm", cls: "rounded-sm", px: "4px", use: "Chips, badges" },
  { token: "--radius-md", cls: "rounded-md", px: "6px", use: "Botões, campos" },
  { token: "--radius-lg", cls: "rounded-lg", px: "8px", use: "Cartões, blocos (base)" },
  { token: "--radius-xl", cls: "rounded-xl", px: "12px", use: "Modais, folhas" },
  { token: "--radius-2xl", cls: "rounded-2xl", px: "16px", use: "Superfícies grandes" },
  { token: "--radius-3xl", cls: "rounded-3xl", px: "20px", use: "Destaques" },
  { token: "--radius-4xl", cls: "rounded-4xl", px: "24px", use: "Blocos maiores" },
]

const meta: Meta = { title: "Foundations/Radius", parameters: { layout: "fullscreen" } }
export default meta
type Story = StoryObj

export const Raio: Story = {
  name: "Raio",
  render: () => (
    <div className="flex flex-col gap-6 p-6">
      <p className="type-meta max-w-prose">
        Base <code className="type-data">--radius: 8px</code>. Os demais derivam dela. O quadro mostra o
        raio aplicado no canto superior esquerdo (o resto é reto para a medida ficar clara).
      </p>
      <div className="grid grid-cols-2 gap-6 sm:grid-cols-4 lg:grid-cols-7">
        {RADII.map((r) => (
          <div key={r.token} className="flex flex-col items-center gap-1.5 text-center">
            <div
              className="size-20 border-2 border-primary bg-primary-soft"
              style={{ borderTopLeftRadius: `var(${r.token})` }}
            />
            <span className="type-section">{r.px}</span>
            <code className="type-data text-muted-foreground">{r.cls}</code>
            <span className="type-meta">{r.use}</span>
          </div>
        ))}
      </div>
    </div>
  ),
}

import type { Meta, StoryObj } from "@storybook/react-vite"
import type { ReactNode } from "react"

/**
 * A escala tipográfica do DS (`type-*` em `src/index.css`), ancorada no corpo = 14px.
 * Cada papel é uma `@utility`; nenhuma tela escreve tamanho de fonte solto.
 */
const SANS = [
  { cls: "type-page", role: "display", spec: "28 / 700", use: "Título da página (um por tela)" },
  { cls: "type-title", role: "título", spec: "18 / 600", use: "Título de cartão, etapa, diálogo" },
  { cls: "type-subtitle", role: "subtítulo", spec: "16 / 600", use: "Título de seção do formulário" },
  { cls: "type-heading", role: "cabeçalho", spec: "15 / 600", use: "h2 de PageSection" },
  { cls: "type-section", role: "forte", spec: "14 / 600", use: "Corpo em destaque, rótulo de bloco" },
  { cls: "type-body", role: "corpo (âncora)", spec: "14 / 400", use: "Texto base" },
  { cls: "type-field", role: "campo", spec: "14 / 500", use: "Label de campo, legenda de controle" },
  { cls: "type-meta", role: "legenda", spec: "12 / 400", use: "Nota auxiliar (muted)" },
  { cls: "type-label", role: "rótulo", spec: "12 / 600", use: "Rótulo de propriedade / metadados (tinta)" },
  { cls: "type-th", role: "coluna", spec: "12 / 600", use: "Cabeçalho de tabela (tinta, caixa alta)" },
]
const MONO = [
  { cls: "type-timer", role: "timer", spec: "20 / 600 · tabular", use: "Tempo restante da janela" },
  { cls: "type-data-title", role: "dado destaque", spec: "18 / 600 · tabular", use: "Número grande" },
  { cls: "type-data", role: "dado", spec: "12 · tabular", use: "Células de dado, tags, ids" },
]

function Specimen({ cls, role, spec, use, sample }: { cls: string; role: string; spec: string; use: string; sample: ReactNode }) {
  return (
    <div className="border-b py-3">
      <div className={cls}>{sample}</div>
      <div className="type-meta mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-0.5">
        <code className="type-data">.{cls}</code>
        <span className="font-semibold">{role}</span>
        <span>{spec}</span>
        <span className="opacity-70">· {use}</span>
      </div>
    </div>
  )
}

const meta: Meta = {
  title: "Foundations/Typography",
  parameters: { layout: "fullscreen" },
}
export default meta
type Story = StoryObj

export const Escala: Story = {
  render: () => (
    <div className="mx-auto flex max-w-3xl flex-col gap-8 p-6">
      {/* Qual é a fonte: deixa explícito no topo. */}
      <section className="flex flex-col gap-3 rounded-lg border bg-muted/30 p-5">
        <div className="type-label">Fonte do Design System</div>
        <div className="text-4xl font-semibold tracking-tight">Noto Sans</div>
        <p className="type-meta max-w-prose leading-relaxed">
          Toda a interface usa <strong>Noto Sans</strong> — texto e títulos (tokens <code className="type-data">--font-sans</code> e <code className="type-data">--font-heading</code>). Os números usam a <strong>mesma</strong> Noto Sans com algarismos tabulares (<code className="type-data">tabular-nums</code>), não uma fonte mono. A família é trocável pelo tema da planta.
        </p>
        <div className="flex flex-wrap gap-x-6 gap-y-1 type-meta">
          <span className="font-normal">Regular 400</span>
          <span className="font-medium">Medium 500</span>
          <span className="font-semibold">SemiBold 600</span>
          <span className="font-bold">Bold 700</span>
        </div>
      </section>
      <section className="flex flex-col">
        <h2 className="type-label mb-2">Texto · Noto Sans</h2>
        {SANS.map((r) => <Specimen key={r.cls} {...r} sample="Permissão de trabalho · liberação da área" />)}
      </section>
      <section className="flex flex-col">
        <h2 className="type-label mb-2">Números · mesma Noto Sans, tabular</h2>
        {MONO.map((r) => <Specimen key={r.cls} {...r} sample="PT-2026-0042 · 07:30 · 1.284" />)}
      </section>
    </div>
  ),
}

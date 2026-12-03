import type { Meta, StoryObj } from "@storybook/react-vite"
import type { ReactNode } from "react"

/**
 * A escala tipográfica do DS (`type-*` em `src/index.css`), ancorada no corpo = 14px.
 * Cada papel é uma `@utility`; nenhuma tela escreve tamanho de fonte solto.
 */
const SANS = [
  { cls: "type-page", role: "display", spec: "28 / 700", use: "Título da página (um por tela)" },
  { cls: "type-title", role: "título", spec: "18 / 600", use: "Título de cartão, etapa, diálogo" },
  { cls: "type-subtitle", role: "subtítulo", spec: "18 / 600", use: "Título de seção do formulário" },
  { cls: "type-heading", role: "cabeçalho", spec: "16 / 600", use: "h2 de PageSection" },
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

/**
 * A escala é par: 12, 14, 16, 18, 20… 28. Nada de valores ímpares (não há 13, 15, 17). Cada degrau
 * agrupa os papéis que compartilham aquele tamanho; o peso é que os separa dentro do degrau.
 */
const SCALE: { px: number; tokens: string }[] = [
  { px: 12, tokens: "meta · label · th · data" },
  { px: 14, tokens: "body · section · field" },
  { px: 16, tokens: "heading" },
  { px: 18, tokens: "title · subtitle · data-title" },
  { px: 20, tokens: "timer" },
  { px: 28, tokens: "page" },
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
      {/* A escala é par; cada degrau mostra o número no próprio tamanho e os papéis que o usam. */}
      <section className="flex flex-col gap-3">
        <h2 className="type-label mb-1">Escala · passos pares (12 · 14 · 16 · 18 · 20 · 28)</h2>
        <div className="flex flex-col divide-y rounded-lg border">
          {SCALE.map((s) => (
            <div key={s.px} className="flex items-baseline gap-4 px-4 py-2.5">
              <span className="w-16 shrink-0 font-semibold tabular-nums leading-none" style={{ fontSize: `${s.px}px` }}>{s.px}</span>
              <code className="type-data shrink-0 opacity-70">{s.px}px</code>
              <span className="type-meta">{s.tokens}</span>
            </div>
          ))}
        </div>
        <p className="type-meta max-w-prose leading-relaxed">
          Só números pares — não há 13, 15, 17. Mudar um papel de tamanho é mexer no token em <code className="type-data">index.css</code>: o app inteiro acompanha, nunca um tamanho solto na tela.
        </p>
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

function Merge({ note, input, output }: { note: string; input: ReactNode; output: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5 rounded-lg border p-4">
      <p className="type-field text-foreground">{note}</p>
      <code className="type-data block whitespace-pre-wrap break-words text-muted-foreground">{input}</code>
      <code className="type-data block whitespace-pre-wrap break-words">→ {output}</code>
    </div>
  )
}

/**
 * Por que o token sempre vale, mesmo dentro de um componente que já define texto (como o `Label`).
 */
export const RegraDoToken: Story = {
  name: "Regra · o token vence",
  render: () => (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 p-6">
      <section className="flex flex-col gap-3">
        <h2 className="type-heading text-foreground">O token tipográfico manda</h2>
        <p className="type-body max-w-prose text-muted-foreground">
          Componentes do DS (como o <code className="type-data">Label</code>) trazem classes próprias de texto (<code className="type-data">text-sm</code>, <code className="type-data">font-medium</code>, <code className="type-data">leading-none</code>). O <code className="type-data">cn</code> do DS conhece os <code className="type-data">type-*</code> e, ao juntar as classes, <strong>remove essas bases quando um token está presente</strong>. Resultado: você põe <code className="type-data">type-heading</code> num <code className="type-data">Label</code> e sai 16/600 de verdade — sem gambiarra por componente.
        </p>
      </section>
      <section className="flex flex-col gap-3">
        <Merge
          note="O token remove as classes base do componente (tamanho, peso, entrelinha):"
          input={`cn("… text-sm leading-none font-medium", "type-heading")`}
          output={`"… type-heading"   // 16 / 600`}
        />
        <Merge
          note="Mas é direcional: um override explícito depois do token continua valendo."
          input={`cn("type-meta", "text-foreground")`}
          output={`"type-meta text-foreground"   // 12px, agora em tinta cheia`}
        />
        <Merge
          note="Vale para peso, entrelinha e troca responsiva do token também:"
          input={`cn("type-meta leading-tight font-semibold", "sm:type-body")`}
          output={`"type-meta leading-tight font-semibold sm:type-body"`}
        />
        <Merge
          note="Dois tokens no mesmo elemento: vence o último (sem acúmulo)."
          input={`cn("type-heading", "type-section")`}
          output={`"type-section"`}
        />
      </section>
      <p className="type-meta max-w-prose leading-relaxed">
        A regra mora em <code className="type-data">src/lib/cn.ts</code> (<code className="type-data">createCn</code> do pacote <code className="type-data">cn</code>), com os <code className="type-data">type-*</code> num grupo que conflita com <code className="type-data">font-size</code>, <code className="type-data">font-weight</code>, <code className="type-data">leading</code>, <code className="type-data">tracking</code> e <code className="type-data">font-style</code> anteriores. Por isso não existe mais tamanho de fonte à mão: o token do DS alimenta o texto inteiro.
      </p>
    </div>
  ),
}

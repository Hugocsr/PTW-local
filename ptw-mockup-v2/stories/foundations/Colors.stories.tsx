import type { Meta, StoryObj } from "@storybook/react-vite"
import { useEffect, useState } from "react"

/**
 * As cores do DS como tokens CSS (`src/index.css`). A **marca** muda com o tema da planta; as **cores
 * de estado** (`--st-*`) são fixas. Alterne claro/escuro na barra de ferramentas para ver cada valor.
 */
function useVar(token: string): string {
  const [val, setVal] = useState("")
  useEffect(() => {
    const read = () => setVal(getComputedStyle(document.documentElement).getPropertyValue(token).trim())
    read()
    const obs = new MutationObserver(read)
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "style", "class"] })
    return () => obs.disconnect()
  }, [token])
  return val
}

function Swatch({ token }: { token: string }) {
  const val = useVar(token)
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <span className="size-9 shrink-0 rounded-md border shadow-elev-2" style={{ background: `var(${token})` }} />
      <span className="min-w-0">
        <code className="type-data block truncate">{token}</code>
        <span className="type-meta block truncate">{val || "—"}</span>
      </span>
    </div>
  )
}

function Group({ title, note, tokens }: { title: string; note?: string; tokens: string[] }) {
  return (
    <section className="flex flex-col gap-3">
      <div>
        <h3 className="type-heading">{title}</h3>
        {note && <p className="type-meta">{note}</p>}
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">{tokens.map((t) => <Swatch key={t} token={t} />)}</div>
    </section>
  )
}

const TONES = ["ok", "pending", "attention", "stop", "neutral"] as const
const TONE_LABEL: Record<(typeof TONES)[number], string> = {
  ok: "ok · concluído, em uso", pending: "pending · sua vez", attention: "attention · revisar/vence",
  stop: "stop · falhou/parado", neutral: "neutral · aguardando",
}

const meta: Meta = { title: "Foundations/Colors", parameters: { layout: "fullscreen" } }
export default meta
type Story = StoryObj

export const Tokens: Story = {
  render: () => (
    <div className="flex flex-col gap-8 p-6">
      <Group title="Marca" note="Trocável pelo tema da planta (tema.json)." tokens={["--primary", "--primary-hover", "--primary-soft", "--primary-foreground"]} />
      <Group title="Superfícies" tokens={["--background", "--foreground", "--card", "--muted", "--muted-foreground", "--surface-canvas", "--surface-fixed", "--surface-row", "--surface-well", "--border", "--border-strong", "--border-hover"]} />
      {/* As três forças de borda como borda de verdade (não preenchimento), com o hover de campo ao vivo. */}
      <section className="flex flex-col gap-3">
        <div>
          <h3 className="type-heading">Bordas · três forças</h3>
          <p className="type-meta">Divisória (<code className="type-data">--border</code>) · campo (<code className="type-data">--border-strong</code>, = <code className="type-data">--input</code>) · hover de campo (<code className="type-data">--border-hover</code>, um passo mais escuro). Passe o mouse no campo abaixo.</p>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="flex flex-col items-start gap-1.5">
            <span className="h-10 w-full rounded-md border border-border" />
            <code className="type-data text-muted-foreground">border-border · divisória</code>
          </div>
          <div className="flex flex-col items-start gap-1.5">
            <span className="h-10 w-full rounded-md border border-input" />
            <code className="type-data text-muted-foreground">border-input · campo parado</code>
          </div>
          <div className="flex flex-col items-start gap-1.5">
            <input readOnly value="Passe o mouse" className="h-10 w-full rounded-md border border-input bg-surface-row px-3 text-sm transition-colors outline-none hover:border-border-hover" />
            <code className="type-data text-muted-foreground">hover:border-border-hover</code>
          </div>
        </div>
        <p className="type-meta max-w-prose leading-relaxed">
          O hover do DS mora nos campos (<code className="type-data">Input</code>, <code className="type-data">Select</code>, <code className="type-data">InputGroup</code>): a borda vai de <code className="type-data">--border-strong</code> para <code className="type-data">--border-hover</code>. Antes os dois eram a mesma cor, então o hover era invisível; agora é um passo real.
        </p>
      </section>
      <Group title="Menu lateral" tokens={["--sidebar", "--sidebar-foreground", "--sidebar-primary", "--sidebar-primary-foreground", "--sidebar-accent", "--sidebar-accent-foreground", "--sidebar-border"]} />
      <section className="flex flex-col gap-3">
        <div>
          <h3 className="type-heading">Estado</h3>
          <p className="type-meta">Fixas, não entram no tema. Cada tom: superfície · borda · texto (≥ 4.5:1) · sólido.</p>
        </div>
        <div className="flex flex-col gap-5">
          {TONES.map((tone) => (
            <div key={tone} className="flex flex-col gap-2">
              <span className="type-label">{TONE_LABEL[tone]}</span>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {(["surface", "border", "fg", "solid"] as const).map((r) => <Swatch key={r} token={`--st-${tone}-${r}`} />)}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  ),
}

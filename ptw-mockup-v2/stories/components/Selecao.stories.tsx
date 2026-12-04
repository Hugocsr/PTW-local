import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { BoldIcon, ItalicIcon } from "lucide-react"
import { RadioGroup, RadioGroupItem, RadioGroupCheck, RadioGroupCheckItem } from "@/components/ui/radio-group"
import { Checkbox } from "@/components/ui/checkbox"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Toggle } from "@/components/ui/toggle"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { cn } from "@/lib/utils"

/** O mesmo destaque do app para "escolher um de poucos" (TOGGLE_ON em `registry/common.tsx`). */
const TOGGLE_ON = "data-[state=on]:border-primary data-[state=on]:bg-primary-soft data-[state=on]:text-primary-hover data-[state=on]:font-semibold"

/**
 * Escolha entre opções (`@/components/ui/*`, shadcn/Tailwind). Esta story importa os **componentes reais**:
 * mexer em `radio-group.tsx`, `checkbox.tsx`, `switch.tsx`, `toggle*.tsx` muda o app e o Storybook juntos.
 * `radio-group` é um componente novo do DS, no padrão do `checkbox`.
 */
const meta: Meta = {
  title: "Components/Selection",
  tags: ["autodocs"],
  parameters: { layout: "padded" },
}
export default meta
type Story = StoryObj

export const Radio: Story = {
  name: "Radio · single choice",
  render: () => (
    <RadioGroup defaultValue="media" aria-label="Classificação de risco" className="w-72">
      {[
        { v: "baixa", l: "Risco baixo" },
        { v: "media", l: "Risco médio" },
        { v: "alta", l: "Risco alto" },
      ].map(({ v, l }) => (
        <div key={v} className="flex items-center gap-2.5">
          <RadioGroupItem value={v} id={`r-${v}`} />
          <Label htmlFor={`r-${v}`}>{l}</Label>
        </div>
      ))}
    </RadioGroup>
  ),
}

/**
 * Variação **check** do radio (`RadioGroupCheck` / `RadioGroupCheckItem`): escolha única que **também
 * desmarca**. Marcador circular com um check, só um item marcado por vez, e reclicar o item marcado volta
 * para "nenhum" (o que o radio padrão não faz). A linha inteira é o alvo; o conteúdo (título, descrição) é
 * filho, estilizado pelo estado com `group-data-[state=checked]/rgc:…`. Herda roving tabindex e setas do
 * Radix. O `RadioGroupItem` padrão (acima) continua igual; esta é a forma usada no modal da Nova PT.
 */
export const CheckRadio: Story = {
  name: "Radio · check variant (deselectable)",
  render: () => {
    const Demo = () => {
      const [v, setV] = useState("quente")
      return (
        <RadioGroupCheck value={v} onValueChange={setV} aria-label="Modelo da PT" className="w-80 divide-y overflow-hidden rounded-lg border">
          {[
            { v: "quente", t: "Trabalho a quente", d: "Solda · Corte" },
            { v: "altura", t: "Trabalho em altura", d: "Em altura" },
            { v: "eletrica", t: "Intervenção elétrica (NR-10)", d: "Elétrica" },
          ].map((o) => (
            <RadioGroupCheckItem key={o.v} value={o.v} className="px-4 py-3">
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="truncate type-field group-data-[state=checked]/rgc:font-semibold group-data-[state=checked]/rgc:text-primary">{o.t}</span>
                <span className="truncate type-meta text-muted-foreground">{o.d}</span>
              </span>
            </RadioGroupCheckItem>
          ))}
        </RadioGroupCheck>
      )
    }
    return <Demo />
  },
}

export const Checkboxes: Story = {
  name: "Checkbox · multiple choice",
  render: () => (
    <fieldset className="w-72">
      {/* Respiro entre legenda e itens: 16px (nunca colado). */}
      <legend className="mb-4 text-sm font-medium">EPIs obrigatórios</legend>
      <div className="flex flex-col gap-3">
        {[
          { v: "capacete", l: "Capacete", on: true },
          { v: "luva", l: "Luva isolante", on: true },
          { v: "cinto", l: "Cinto de segurança", on: false },
          { v: "mascara", l: "Máscara facial", on: false },
        ].map(({ v, l, on }) => (
          <div key={v} className="flex items-center gap-2.5">
            <Checkbox id={`c-${v}`} defaultChecked={on} />
            <Label htmlFor={`c-${v}`}>{l}</Label>
          </div>
        ))}
      </div>
    </fieldset>
  ),
}

const EPIS = [
  { v: "capacete", l: "Capacete" },
  { v: "luva", l: "Luva isolante" },
  { v: "cinto", l: "Cinto de segurança" },
  { v: "mascara", l: "Máscara facial" },
]

/**
 * Estado **indeterminado** (traço horizontal): um "marcar todos" quando só parte da lista está marcada. É o
 * terceiro estado do checkbox, além de marcado e vazio — usado no cabeçalho de seleção de listas e tabelas.
 */
export const Indeterminado: Story = {
  name: "Checkbox · indeterminate (select all)",
  render: () => {
    const Demo = () => {
      const [sel, setSel] = useState<string[]>(["capacete", "luva"])
      const all = sel.length === EPIS.length
      const none = sel.length === 0
      const header: boolean | "indeterminate" = all ? true : none ? false : "indeterminate"
      return (
        <fieldset className="w-72">
          <legend className="sr-only">EPIs obrigatórios</legend>
          {/* Cabeçalho "marcar todos": marcado, vazio ou indeterminado conforme a lista. */}
          <div className="flex items-center gap-2.5 border-b pb-3">
            <Checkbox
              id="c-all"
              checked={header}
              onCheckedChange={(v) => setSel(v === true ? EPIS.map((e) => e.v) : [])}
            />
            <Label htmlFor="c-all" className="font-medium">Marcar todos</Label>
          </div>
          <div className="mt-3 flex flex-col gap-3">
            {EPIS.map(({ v, l }) => (
              <div key={v} className="flex items-center gap-2.5">
                <Checkbox
                  id={`ci-${v}`}
                  checked={sel.includes(v)}
                  onCheckedChange={(on) =>
                    setSel((prev) => (on ? [...prev, v] : prev.filter((x) => x !== v)))
                  }
                />
                <Label htmlFor={`ci-${v}`}>{l}</Label>
              </div>
            ))}
          </div>
        </fieldset>
      )
    }
    return <Demo />
  },
}

export const Switches: Story = {
  name: "Switch · on and off",
  render: () => (
    <div className="flex w-80 flex-col gap-4">
      <div className="flex items-center justify-between">
        <Label htmlFor="sw-prende">Prende o equipamento</Label>
        <Switch id="sw-prende" defaultChecked />
      </div>
      <div className="flex items-center justify-between">
        <Label htmlFor="sw-noturno">Turno noturno</Label>
        <Switch id="sw-noturno" />
      </div>
      <div className="flex items-center justify-between opacity-100">
        <Label htmlFor="sw-off">Notificações (em breve)</Label>
        <Switch id="sw-off" disabled />
      </div>
    </div>
  ),
}

export const Toggles: Story = {
  name: "Toggle · two-state button",
  render: () => (
    <div className="flex items-center gap-3">
      <Toggle aria-label="Negrito" variant="outline"><BoldIcon /></Toggle>
      <Toggle aria-label="Itálico" variant="outline" defaultPressed><ItalicIcon /></Toggle>
      <Toggle variant="outline">Mostrar finalizadas</Toggle>
    </div>
  ),
}

export const GrupoSegmentado: Story = {
  name: "ToggleGroup · filters",
  render: () => (
    <div className="flex max-w-xl flex-col gap-6">
      {/* Escolha única de poucos (ex.: "Quem assina") agora é o Segmented — ver a categoria Segmented.
          Aqui ficam só os filtros, que é o papel real do ToggleGroup. */}
      {/* Espaçado, quebra linha: filtro de uma escolha, como o Histórico da PT. */}
      <div className="flex flex-col gap-2">
        <span className="type-label text-muted-foreground">Filtrar histórico</span>
        <ToggleGroup type="single" variant="outline" defaultValue="todos" aria-label="Filtrar histórico" className="flex-wrap justify-start">
          {[["todos", "Todos"], ["assinou", "Assinaturas"], ["negado", "Negados"], ["revisoes", "Revisões"]].map(([v, l]) => (
            <ToggleGroupItem key={v} value={v} className={cn("min-h-11 md:min-h-9", TOGGLE_ON)}>{l}</ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

      {/* Várias escolhas: grupos de eventos, como na Auditoria. */}
      <div className="flex flex-col gap-2">
        <span className="type-label text-muted-foreground">Grupos de eventos</span>
        <ToggleGroup type="multiple" variant="outline" defaultValue={["pt", "sistema"]} aria-label="Grupos de eventos" className="flex-wrap justify-start">
          {[["pt", "PT"], ["cadastro", "Cadastro"], ["sessao", "Sessão"], ["sistema", "Sistema"]].map(([v, l]) => (
            <ToggleGroupItem key={v} value={v} className={cn("min-h-11 md:min-h-9", TOGGLE_ON)}>{l}</ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

      {/* Ícones (lucide): barra de duas opções, estado pressionado. */}
      <div className="flex flex-col gap-2">
        <span className="type-label text-muted-foreground">Formatação</span>
        <ToggleGroup type="multiple" variant="outline" defaultValue={["negrito"]} aria-label="Formatação">
          <ToggleGroupItem value="negrito" aria-label="Negrito" className={cn("min-h-11 md:min-h-9", TOGGLE_ON)}><BoldIcon /></ToggleGroupItem>
          <ToggleGroupItem value="italico" aria-label="Itálico" className={cn("min-h-11 md:min-h-9", TOGGLE_ON)}><ItalicIcon /></ToggleGroupItem>
        </ToggleGroup>
      </div>
    </div>
  ),
}

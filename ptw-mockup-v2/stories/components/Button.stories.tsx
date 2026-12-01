import type { Meta, StoryObj } from "@storybook/react-vite"
import { PlusIcon, ArrowRightIcon, Trash2Icon, SettingsIcon, MoreHorizontalIcon } from "lucide-react"
import { Button } from "@/components/ui/button"

/** Variantes do botão, na ordem do DS, com o rótulo de uso (o `variant` real entre parênteses). */
const VARIANTS = [
  { v: "default", label: "Primária" },
  { v: "secondary", label: "Secundária" },
  { v: "outline", label: "Terciária" },
  { v: "ghost", label: "Ghost" },
  { v: "link", label: "Link" },
  { v: "stop", label: "Destrutivo" },
  { v: "destructive", label: "Destrutivo · contorno" },
] as const

/** Tamanhos com altura fixa (o ícone acompanha a altura). */
const SIZES = [
  { s: "lg", label: "Large", h: "44 px" },
  { s: "default", label: "Padrão", h: "40 px" },
  { s: "sm", label: "Pequeno", h: "36 px" },
  { s: "xs", label: "XS · denso", h: "32 px" },
] as const

/**
 * Botão do DS (`@/components/ui/button`, shadcn + CVA). Esta story importa o **componente real**: mexer em
 * `button.tsx` muda o app e o Storybook juntos. Uma ação preenchida na cor de marca por região (primária azul);
 * `stop`/`destructive` usam a paleta de estado (vermelho). Ícone com `data-icon="inline-start|inline-end"`.
 */
const meta: Meta<typeof Button> = {
  title: "Components/Button",
  component: Button,
  tags: ["autodocs"],
  args: { children: "Botão", variant: "default", size: "default" },
  argTypes: {
    variant: { control: "select", options: VARIANTS.map((x) => x.v) },
    size: { control: "select", options: ["lg", "default", "sm", "xs", "icon", "icon-sm", "icon-lg", "icon-xs"] },
    disabled: { control: "boolean" },
  },
  parameters: { layout: "centered" },
}
export default meta
type Story = StoryObj<typeof Button>

export const Playground: Story = {}

export const Variantes: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div className="flex max-w-xl flex-wrap items-center gap-3">
      {VARIANTS.map(({ v, label }) => (
        <Button key={v} variant={v}>{label}</Button>
      ))}
    </div>
  ),
}

export const Tamanhos: Story = {
  name: "Sizes · 44 / 40 / 36 / 32",
  parameters: { controls: { disable: true } },
  render: () => (
    <div className="flex flex-col gap-4">
      {SIZES.map(({ s, label, h }) => (
        <div key={s} className="flex items-center gap-4">
          <span className="type-meta w-24">{label}</span>
          <Button size={s}>Botão</Button>
          <span className="type-data text-muted-foreground">{h}</span>
        </div>
      ))}
    </div>
  ),
}

export const ComIcone: Story = {
  name: "With icon · left / right / icon only",
  parameters: { controls: { disable: true } },
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <Button><PlusIcon data-icon="inline-start" />Ícone à esquerda</Button>
      <Button variant="secondary">Ícone à direita<ArrowRightIcon data-icon="inline-end" /></Button>
      <Button variant="outline">Sem ícone</Button>
      <Button variant="outline" size="icon" aria-label="Configurar"><SettingsIcon /></Button>
      <Button variant="ghost" size="icon" aria-label="Mais"><MoreHorizontalIcon /></Button>
      <Button variant="destructive" size="icon" aria-label="Remover"><Trash2Icon /></Button>
    </div>
  ),
}

export const Matriz: Story = {
  name: "Matrix · variant × size",
  parameters: { controls: { disable: true } },
  render: () => (
    <table className="border-separate border-spacing-3">
      <thead>
        <tr>
          <th scope="col"><span className="sr-only">Variante</span></th>
          {SIZES.map(({ s, label }) => (
            <th key={s} scope="col" className="type-th px-1 text-left">{label}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {VARIANTS.map(({ v, label }) => (
          <tr key={v}>
            <th scope="row" className="type-field pr-3 text-right whitespace-nowrap">{label}</th>
            {SIZES.map(({ s }) => (
              <td key={s}><Button variant={v} size={s}>Botão</Button></td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  ),
}

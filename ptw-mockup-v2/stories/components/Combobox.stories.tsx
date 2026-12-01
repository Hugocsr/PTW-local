import type { Meta, StoryObj } from "@storybook/react-vite"
import { useMemo, useState } from "react"
import { ChevronsUpDownIcon, SearchIcon, XIcon, CheckIcon } from "lucide-react"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"

type Opt = { value: string; label: string }

const EQUIPS: Opt[] = [
  { value: "caldeira", label: "Caldeira de recuperação" },
  { value: "digestor", label: "Digestor contínuo" },
  { value: "secagem", label: "Secagem e enfardamento" },
  { value: "evaporador", label: "Evaporador de licor" },
  { value: "turbo", label: "Turbo gerador 2" },
  { value: "agua", label: "Tratamento de água" },
  { value: "precipitador", label: "Precipitador eletrostático" },
  { value: "linha-fibra", label: "Linha de fibra" },
  { value: "branqueamento", label: "Branqueamento" },
  { value: "recaustificacao", label: "Recaustificação" },
  { value: "forno-cal", label: "Forno de cal" },
  { value: "efluentes", label: "Estação de efluentes" },
]
const EQUIPS_CURTOS = EQUIPS.slice(0, 5)

/**
 * Regra do DS: a **busca só aparece com mais de 8 itens**. Abaixo disso a lista inteira já cabe na tela e o
 * campo de busca só atrapalha. A regra vive no componente (`SEARCH_THRESHOLD`), não só na prosa.
 */
const SEARCH_THRESHOLD = 8
const hasSearch = (options: Opt[]) => options.length > SEARCH_THRESHOLD

/**
 * Seleção a partir de uma lista (shadcn/Tailwind). `Select` para listas curtas; **Combobox** com busca para
 * muitos itens; **Multi-select** quando vale escolher vários. A busca usa `InputGroup` (fundo branco, não
 * parece desabilitada), os itens têm espaçamento confortável, o gatilho do multi-select mostra a **contagem**
 * (não cresce na vertical) e a busca aparece só acima de 8 itens. Fonte e tamanho do DS (Noto Sans, `text-sm`).
 */
const meta: Meta = {
  title: "Components/Combobox",
  tags: ["autodocs"],
  parameters: { layout: "padded" },
}
export default meta
type Story = StoryObj

/* ---------- peças reaproveitadas ---------- */

function Busca({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <InputGroup>
      <InputGroupAddon align="inline-start"><SearchIcon /></InputGroupAddon>
      <InputGroupInput value={value} onChange={(e) => onChange(e.target.value)} placeholder="Buscar equipamento" aria-label="Buscar equipamento" autoFocus />
      {value && (
        <InputGroupAddon align="inline-end">
          <InputGroupButton size="icon-xs" aria-label="Limpar busca" onClick={() => onChange("")}><XIcon /></InputGroupButton>
        </InputGroupAddon>
      )}
    </InputGroup>
  )
}

function Opcao({ label, checked, multi, onClick }: { label: string; checked: boolean; multi?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      role="option"
      aria-selected={checked}
      onClick={onClick}
      className="flex w-full items-center gap-2.5 rounded-md px-2 py-2 text-left text-sm transition-colors hover:bg-muted"
    >
      {multi ? (
        <span className={cn("flex size-4 shrink-0 items-center justify-center rounded-[4px] border", checked ? "border-primary bg-primary text-primary-foreground" : "border-input")}>
          {checked && <CheckIcon className="size-3" />}
        </span>
      ) : (
        <CheckIcon className={cn("size-4 shrink-0 text-primary", checked ? "opacity-100" : "opacity-0")} />
      )}
      <span className="min-w-0 flex-1">{label}</span>
    </button>
  )
}

/* ---------- Select ---------- */

export const SelectSimples: Story = {
  name: "Select · short list",
  render: () => (
    <div className="flex w-72 flex-col gap-2">
      <Label htmlFor="cb-area">Área</Label>
      <Select defaultValue="caldeira">
        <SelectTrigger id="cb-area" className="w-full"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectLabel>Linha de produção</SelectLabel>
            <SelectItem value="caldeira">Caldeira de recuperação</SelectItem>
            <SelectItem value="digestor">Digestor contínuo</SelectItem>
          </SelectGroup>
          <SelectSeparator />
          <SelectGroup>
            <SelectLabel>Utilidades</SelectLabel>
            <SelectItem value="turbo">Turbo gerador 2</SelectItem>
            <SelectItem value="agua">Tratamento de água</SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>
    </div>
  ),
}

export const Desabilitado: Story = {
  name: "Disabled",
  render: () => (
    <div className="flex w-72 flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Label htmlFor="cb-dis-area">Área</Label>
        <Select defaultValue="caldeira" disabled>
          <SelectTrigger id="cb-dis-area" className="w-full"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="caldeira">Caldeira de recuperação</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="cb-dis-eq">Equipamento</Label>
        <Button id="cb-dis-eq" variant="outline" role="combobox" disabled className="w-full justify-between font-normal">
          <span className="min-w-0 truncate">Selecione o equipamento</span>
          <ChevronsUpDownIcon className="shrink-0 text-muted-foreground" />
        </Button>
      </div>
    </div>
  ),
}

/* ---------- Combobox (single) ---------- */

function SingleCombobox({ id, options }: { id: string; options: Opt[] }) {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState("")
  const [value, setValue] = useState("")
  const chosen = options.find((e) => e.value === value)
  const search = hasSearch(options)
  const list = useMemo(() => (search ? options.filter((e) => e.label.toLowerCase().includes(q.toLowerCase())) : options), [search, options, q])
  return (
    <Popover open={open} onOpenChange={(o) => { setOpen(o); if (!o) setQ("") }}>
      <PopoverTrigger asChild>
        <Button id={id} variant="outline" role="combobox" aria-expanded={open} className="w-full justify-between font-normal">
          <span className={cn("min-w-0 truncate", !chosen && "text-muted-foreground")}>{chosen ? chosen.label : "Selecione o equipamento"}</span>
          <ChevronsUpDownIcon className="shrink-0 text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72 p-0">
        {search && <div className="p-2"><Busca value={q} onChange={setQ} /></div>}
        <div role="listbox" className={cn("flex max-h-64 flex-col gap-1 overflow-y-auto p-2", search && "border-t")}>
          {list.length === 0 && <p className="px-2 py-6 text-center text-sm text-muted-foreground">Nenhum equipamento encontrado.</p>}
          {list.map((e) => (
            <Opcao key={e.value} label={e.label} checked={value === e.value} onClick={() => { setValue(e.value === value ? "" : e.value); setOpen(false) }} />
          ))}
        </div>
      </PopoverContent>
    </Popover>
  )
}

export const ComboboxCurto: Story = {
  name: "Combobox · up to 8 items (no search)",
  render: () => (
    <div className="flex w-72 flex-col gap-2">
      <Label htmlFor="cb-curto">Equipamento</Label>
      <SingleCombobox id="cb-curto" options={EQUIPS_CURTOS} />
    </div>
  ),
}

export const ComboboxBusca: Story = {
  name: "Combobox · more than 8 (with search)",
  render: () => (
    <div className="flex w-72 flex-col gap-2">
      <Label htmlFor="cb-longo">Equipamento</Label>
      <SingleCombobox id="cb-longo" options={EQUIPS} />
    </div>
  ),
}

/* ---------- Multi-select ---------- */

export const MultiSelect: Story = {
  name: "Multi-select · count and actions",
  render: () => {
    const Demo = () => {
      const [open, setOpen] = useState(false)
      const [q, setQ] = useState("")
      const [onlySel, setOnlySel] = useState(false)
      const [sel, setSel] = useState<string[]>(["caldeira", "digestor"])
      const search = hasSearch(EQUIPS)
      const toggle = (v: string) => setSel((s) => (s.includes(v) ? s.filter((x) => x !== v) : [...s, v]))
      const list = useMemo(
        () => EQUIPS.filter((e) => (search ? e.label.toLowerCase().includes(q.toLowerCase()) : true)).filter((e) => (onlySel ? sel.includes(e.value) : true)),
        [search, q, onlySel, sel]
      )
      return (
        <div className="flex w-80 flex-col gap-2">
          <Label htmlFor="cb-multi">Equipamentos afetados</Label>
          <Popover open={open} onOpenChange={(o) => { setOpen(o); if (!o) { setQ(""); setOnlySel(false) } }}>
            <PopoverTrigger asChild>
              {/* Altura fixa: mostra a contagem, não cresce ao selecionar. */}
              <Button id="cb-multi" variant="outline" role="combobox" aria-expanded={open} className="w-full justify-between font-normal">
                <span className={cn("min-w-0 truncate", sel.length === 0 && "text-muted-foreground")}>
                  {sel.length === 0 ? "Selecione os equipamentos" : `${sel.length} selecionado${sel.length === 1 ? "" : "s"}`}
                </span>
                <ChevronsUpDownIcon className="shrink-0 text-muted-foreground" />
              </Button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-80 p-2">
              {/* Busca, linha de seleção e lista no mesmo ritmo (gap-2): mesmo respiro acima e abaixo. */}
              <div className="flex flex-col gap-2">
                {search && <Busca value={q} onChange={setQ} />}
                <div className="flex items-center justify-between px-0.5 text-xs">
                  <span className="text-muted-foreground">{sel.length} selecionado{sel.length === 1 ? "" : "s"}</span>
                  <div className="flex items-center gap-2">
                    <button type="button" className="font-medium text-primary hover:underline" onClick={() => setOnlySel((s) => !s)}>
                      {onlySel ? "Mostrar todos" : "Mostrar selecionados"}
                    </button>
                    <span className="text-border">·</span>
                    <button type="button" className="font-medium text-primary hover:underline disabled:opacity-40" disabled={sel.length === 0} onClick={() => setSel([])}>
                      Limpar
                    </button>
                  </div>
                </div>
                <div role="listbox" aria-multiselectable className="flex max-h-64 flex-col gap-1 overflow-y-auto">
                  {list.length === 0 && <p className="px-2 py-6 text-center text-sm text-muted-foreground">Nenhum equipamento encontrado.</p>}
                  {list.map((e) => (
                    <Opcao key={e.value} label={e.label} checked={sel.includes(e.value)} multi onClick={() => toggle(e.value)} />
                  ))}
                </div>
              </div>
            </PopoverContent>
          </Popover>
        </div>
      )
    }
    return <Demo />
  },
}

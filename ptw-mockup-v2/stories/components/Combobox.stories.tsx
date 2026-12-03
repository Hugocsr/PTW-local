import type { Meta, StoryObj } from "@storybook/react-vite"
import { useMemo, useState } from "react"
import { ChevronsUpDownIcon } from "lucide-react"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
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
import { ComboboxActions, ComboboxOption, ComboboxSearch, comboTriggerClass, SEARCH_THRESHOLD } from "@/components/ui/combobox"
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

const hasSearch = (options: Opt[]) => options.length > SEARCH_THRESHOLD

/**
 * Seleção a partir de uma lista. `Select` para listas curtas; **Combobox** com busca para muitos itens;
 * **Multi-select** quando vale escolher vários.
 *
 * Estas histórias compõem as **peças reais do DS** (`ComboboxSearch`, `ComboboxOption`, `comboTriggerClass`,
 * `SEARCH_THRESHOLD` de `ui/combobox`) — as mesmas que `SearchSelect` (um) e `PickList` (vários) usam no app.
 * Assim a documentação e a aplicação não divergem. Regras do DS: a busca usa `InputGroup` de fundo branco, o
 * gatilho **espelha o Input** (mesma borda) e fica com a **borda primária** ao abrir, a opção mostra o estado
 * com uma **marca** (quadrado no multi, check no simples) e a **busca aparece só acima de 8 itens**.
 */
const meta: Meta = {
  title: "Components/Combobox",
  tags: ["autodocs"],
  parameters: { layout: "padded" },
}
export default meta
type Story = StoryObj

/* ---------- Select (lista curta) ---------- */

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
        <Button id="cb-dis-eq" variant="outline" role="combobox" disabled className={comboTriggerClass}>
          <span className="min-w-0 flex-1 truncate text-muted-foreground">Selecione o equipamento</span>
          <ChevronsUpDownIcon className="shrink-0 text-muted-foreground" />
        </Button>
      </div>
    </div>
  ),
}

/* ---------- Combobox (escolha única) ---------- */

function SingleCombobox({ id, options }: { id: string; options: Opt[] }) {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState("")
  const [value, setValue] = useState("")
  const chosen = options.find((e) => e.value === value)
  const search = hasSearch(options)
  const list = useMemo(() => (search && q ? options.filter((e) => e.label.toLowerCase().includes(q.toLowerCase())) : options), [search, options, q])
  return (
    <Popover open={open} onOpenChange={(o) => { setOpen(o); if (!o) setQ("") }}>
      <PopoverTrigger asChild>
        <Button id={id} variant="outline" role="combobox" aria-expanded={open} className={comboTriggerClass}>
          <span className={cn("min-w-0 flex-1 truncate", !chosen && "text-muted-foreground")}>{chosen ? chosen.label : "Selecione o equipamento"}</span>
          <ChevronsUpDownIcon className="shrink-0 text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-(--radix-popover-trigger-width) min-w-72 p-2">
        <div className="flex flex-col gap-2">
          {search && <ComboboxSearch value={q} onChange={setQ} placeholder="Buscar equipamento" ariaLabel="Buscar equipamento" clearLabel="Limpar busca" />}
          <div role="listbox" className="flex max-h-64 flex-col gap-1 overflow-y-auto">
            {list.length === 0 && <p className="px-2 py-6 text-center text-sm text-muted-foreground">Nenhum equipamento encontrado.</p>}
            {list.map((e) => (
              <ComboboxOption key={e.value} checked={value === e.value} onSelect={() => { setValue(e.value === value ? "" : e.value); setOpen(false) }}>
                {e.label}
              </ComboboxOption>
            ))}
          </div>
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
      const [sel, setSel] = useState<string[]>(["caldeira", "digestor"])
      const search = hasSearch(EQUIPS)
      const toggle = (v: string) => setSel((s) => (s.includes(v) ? s.filter((x) => x !== v) : [...s, v]))
      const list = useMemo(
        () => (search && q ? EQUIPS.filter((e) => e.label.toLowerCase().includes(q.toLowerCase())) : EQUIPS),
        [search, q]
      )
      return (
        <div className="flex w-80 flex-col gap-2">
          <Label htmlFor="cb-multi">Equipamentos afetados</Label>
          <Popover open={open} onOpenChange={(o) => { setOpen(o); if (!o) { setQ(""); setOnlySel(false) } }}>
            <PopoverTrigger asChild>
              {/* Altura fixa: mostra a contagem "N de T", não cresce ao selecionar. */}
              <Button id="cb-multi" variant="outline" role="combobox" aria-expanded={open} className={comboTriggerClass}>
                <span className={cn("min-w-0 flex-1 truncate", sel.length === 0 && "text-muted-foreground")}>
                  {sel.length === 0 ? "Selecione os equipamentos" : <>Equipamentos<span className="type-meta tabular-nums"> · {sel.length} de {EQUIPS.length}</span></>}
                </span>
                <ChevronsUpDownIcon className="shrink-0 text-muted-foreground" />
              </Button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-(--radix-popover-trigger-width) min-w-80 p-2">
              <div className="flex flex-col gap-2">
                {search && <ComboboxSearch value={q} onChange={setQ} placeholder="Buscar equipamento" ariaLabel="Buscar equipamento" clearLabel="Limpar busca" />}
                <div role="listbox" aria-multiselectable className="flex max-h-64 flex-col gap-1 overflow-y-auto">
                  {list.length === 0 && <p className="px-2 py-6 text-center text-sm text-muted-foreground">Nenhum equipamento encontrado.</p>}
                  {list.map((e) => (
                    <ComboboxOption key={e.value} multi checked={sel.includes(e.value)} onSelect={() => toggle(e.value)}>
                      {e.label}
                    </ComboboxOption>
                  ))}
                </div>
                {/* "Marcar todos / Limpar" no rodapé: separador + esquerda/direita. */}
                <ComboboxActions
                  selectAllLabel="Marcar todos" clearLabel="Limpar"
                  onSelectAll={() => setSel(EQUIPS.map((e) => e.value))}
                  onClear={() => setSel([])} clearDisabled={sel.length === 0}
                />
              </div>
            </PopoverContent>
          </Popover>
        </div>
      )
    }
    return <Demo />
  },
}

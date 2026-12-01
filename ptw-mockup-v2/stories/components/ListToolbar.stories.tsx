import type { Meta, StoryObj } from "@storybook/react-vite"
import { useId, useMemo, useState } from "react"
import { CircleCheckIcon, ClockIcon, CircleDashedIcon, SearchXIcon } from "lucide-react"
import { ListToolbar } from "@/components/shell/Page"
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { EmptyState } from "@/components/shell/EmptyState"
import { StatusBadge, type StatusTone } from "@/components/shell/Status"

/**
 * **Barra de lista** (`ListToolbar`, de `@/components/shell/Page`): a faixa de busca + filtro + total que
 * abre toda tela de lista (Quadro, Ativos, Modelos, Auditoria), sempre pelo `DataTable`. Esta story importa o
 * **componente real**: mexer em `Page.tsx`/`DataTable.tsx` muda o app e o Storybook juntos.
 *
 * **O contrato (oficial, para toda lista seguir igual):**
 * - **Rótulos** ("Buscar" e o do filtro): caixa normal, **nunca** caixa alta; **12px** (`text-xs`), menores
 *   que o texto do campo (14px); discretos (`text-muted-foreground`). Busca e filtro usam o **mesmo** rótulo.
 * - **Rótulo → campo: 8px** (`gap-2`), o mesmo espaçamento de campo do resto do DS (ver *Field*).
 * - **Alturas iguais**: busca, filtro e "Limpar filtros" na mesma altura (`h-11` no celular, `h-9` no
 *   computador) — inputs acompanham os tamanhos dos botões.
 * - **Respiro**: mais distância horizontal entre a busca e o filtro (`@3xl:gap-x-6`); a busca ocupa ~20rem.
 * - **"Limpar filtros" sempre visível**, só **ativa** quando há busca ou filtro; ao clicar, volta tudo para
 *   "Todos" e limpa a busca. O total ("N de M") aparece à direita quando algo está filtrando.
 * - **Sem resultado**: a lista troca o corpo pelo `EmptyState` (ícone + título + subtítulo), com a ação
 *   "Limpar filtros" (ver a story *EmptyState*).
 *
 * Em container estreito (abaixo de `@3xl`) a faixa empilha: busca, filtro e total um sob o outro.
 */
const meta: Meta<typeof ListToolbar> = {
  title: "Components/ListToolbar",
  component: ListToolbar,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
}
export default meta
type Story = StoryObj<typeof ListToolbar>

type Row = { code: string; servico: string; area: string; status: "ativa" | "sua_vez" | "aguardando"; tone: StatusTone; estado: string; icon: typeof ClockIcon }
const ROWS: Row[] = [
  { code: "PT-2026-0481", servico: "Solda em tubulação", area: "Recuperação", status: "sua_vez", tone: "pending", estado: "Sua vez", icon: ClockIcon },
  { code: "PT-2026-0479", servico: "Limpeza de tanque", area: "Pátio de cavacos", status: "ativa", tone: "ok", estado: "Ativa", icon: CircleCheckIcon },
  { code: "PT-2026-0475", servico: "Troca de rolamento", area: "Linha de secagem", status: "aguardando", tone: "neutral", estado: "Aguardando", icon: CircleDashedIcon },
  { code: "PT-2026-0470", servico: "Inspeção de válvula", area: "Recuperação", status: "ativa", tone: "ok", estado: "Ativa", icon: CircleCheckIcon },
]
const STATUS = [
  { value: "sua_vez", label: "Sua vez" },
  { value: "ativa", label: "Ativa" },
  { value: "aguardando", label: "Aguardando" },
] as const

/** O rótulo do filtro é idêntico ao da busca: 12px, caixa normal, discreto. */
const FILTER_LABEL = "text-xs leading-none font-medium text-muted-foreground"

function ToolbarDemo({ startSearch = "" }: { startSearch?: string }) {
  const [search, setSearch] = useState(startSearch)
  const [status, setStatus] = useState("")
  const selId = useId()
  const filtering = search.trim() !== "" || status !== ""
  const rows = useMemo(
    () => ROWS.filter((r) => (status === "" || r.status === status) && (search.trim() === "" || `${r.code} ${r.servico} ${r.area}`.toLowerCase().includes(search.trim().toLowerCase()))),
    [search, status],
  )
  const clearAll = () => { setSearch(""); setStatus("") }

  return (
    <ListToolbar
      search={{ value: search, onChange: setSearch, label: "Buscar PT, serviço ou área" }}
      filtering={filtering}
      onClear={clearAll}
      count={{ shown: rows.length, total: ROWS.length, noun: ["PT", "PTs"] }}
      filters={
        // Mesmo molde do filtro do DataTable: rótulo de 12px (gap-2) sobre um Select da altura do campo.
        <div className="flex flex-col gap-2">
          <label htmlFor={selId} className={FILTER_LABEL}>Situação</label>
          <Select value={status || "todos"} onValueChange={(v) => setStatus(v === "todos" ? "" : v)}>
            <SelectTrigger id={selId} className="min-h-11 w-full md:min-h-9 @3xl:w-56"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="todos">Todas as situações</SelectItem>
                {STATUS.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
      }
    >
      {rows.length === 0 ? (
        <EmptyState
          icon={SearchXIcon}
          title="Nenhuma PT encontrada"
          description="Nenhuma PT corresponde à busca e ao filtro atuais."
          action={<button type="button" onClick={clearAll} className="type-body font-medium text-primary hover:underline">Limpar filtros</button>}
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Número</TableHead>
              <TableHead>Serviço</TableHead>
              <TableHead>Área</TableHead>
              <TableHead>Estado</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.code}>
                <TableCell className="font-medium tabular-nums">{r.code}</TableCell>
                <TableCell>{r.servico}</TableCell>
                <TableCell>{r.area}</TableCell>
                <TableCell><StatusBadge tone={r.tone} icon={r.icon}>{r.estado}</StatusBadge></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </ListToolbar>
  )
}

/** Busca à esquerda (~20rem), filtro "Situação" ao lado, "Limpar filtros" e o total à direita. */
export const Padrao: Story = {
  name: "Busca, filtro e total",
  render: () => <ToolbarDemo />,
}

/** Com uma busca que não casa com nada, o corpo vira o `EmptyState` padrão, com a ação "Limpar filtros". */
export const SemResultado: Story = {
  name: "Sem resultado · empty state",
  render: () => <ToolbarDemo startSearch="andaime suspenso" />,
}

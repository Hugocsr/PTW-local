import type { Meta, StoryObj } from "@storybook/react-vite"
import { CircleCheckIcon, ClockIcon, CircleDashedIcon } from "lucide-react"
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table"
import { StatusBadge } from "@/components/shell/Status"

/**
 * **Table** (`@/components/ui/table`): a base das tabelas do app (Quadro, Ativos, Auditoria, via
 * `DataTable`), sempre sem cartão, com cabeçalho `type-th`, linhas com divisória e realce no hover.
 * Códigos e números usam a própria Noto Sans com algarismos tabulares (DESIGN.md · Tabular para dados).
 */
const meta: Meta = {
  title: "Components/Table",
  tags: ["autodocs"],
  parameters: { layout: "padded" },
}
export default meta
type Story = StoryObj

const ROWS = [
  { code: "PT-2026-0481", servico: "Solda em tubulação", area: "Recuperação", tone: "pending", estado: "Sua vez", icon: ClockIcon },
  { code: "PT-2026-0479", servico: "Limpeza de tanque", area: "Pátio de cavacos", tone: "ok", estado: "Ativa", icon: CircleCheckIcon },
  { code: "PT-2026-0475", servico: "Troca de rolamento", area: "Linha de secagem", tone: "neutral", estado: "Aguardando", icon: CircleDashedIcon },
] as const

export const Padrao: Story = {
  name: "Tabela de PTs",
  render: () => (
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
        {ROWS.map((r) => (
          <TableRow key={r.code}>
            <TableCell className="font-medium tabular-nums">{r.code}</TableCell>
            <TableCell>{r.servico}</TableCell>
            <TableCell>{r.area}</TableCell>
            <TableCell><StatusBadge tone={r.tone} icon={r.icon}>{r.estado}</StatusBadge></TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  ),
}

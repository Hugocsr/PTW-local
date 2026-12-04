import type { LucideIcon } from "lucide-react"
import type { ReactNode } from "react"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { cn } from "@/lib/utils"

/**
 * Empty state padrão do Design System: ícone, título e subtítulo centralizados, com uma ação opcional.
 * Um só modelo para a lista sem resultado (busca/filtro), a tela sem dados ainda e o estado vazio de um
 * painel. Compõe os primitivos de `ui/empty` (não edita o shadcn). Documentado em Storybook
 * (`Components/EmptyState`). O frame da página continua à esquerda; só o conteúdo vazio centraliza.
 */
export function EmptyState({ icon: Icon, title, description, action, mediaVariant = "icon", className }: {
  icon?: LucideIcon
  title: ReactNode
  description?: ReactNode
  /** Ação opcional abaixo do texto (ex.: "Limpar filtros", "Novo modelo"). */
  action?: ReactNode
  /** Forma do ícone: "icon" (quadradinho padrão) ou "icon-circle" (círculo grande, para o vazio de um painel). */
  mediaVariant?: "icon" | "icon-circle"
  className?: string
}) {
  return (
    <Empty className={cn("items-center justify-center gap-5 border-0 text-center", className)}>
      <EmptyHeader className="items-center">
        {Icon && <EmptyMedia variant={mediaVariant}><Icon aria-hidden /></EmptyMedia>}
        <EmptyTitle>{title}</EmptyTitle>
        {description && <EmptyDescription>{description}</EmptyDescription>}
      </EmptyHeader>
      {action}
    </Empty>
  )
}

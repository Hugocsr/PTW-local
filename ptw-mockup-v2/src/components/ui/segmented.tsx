import * as React from "react"
import { type LucideIcon } from "lucide-react"
import { cn } from "cn"

/**
 * Segmented (switcher) — escolha única num trilho de cantos arredondados (`rounded-2xl`) com leve tom da marca
 * (segue `--primary`, muda com a identidade visual); o item ativo é uma pílula branca (`background`,
 * `rounded-xl`) embutida, com sombra leve. Um único formato, usado tanto para **alternar modos de exibição**
 * (ex.: "Lista de documentos" × "Linha do tempo") quanto para uma **escolha única em formulário** (ex.: "Quem
 * assina": Cargo × Pessoa). Difere das Abas (trocam painéis de conteúdo) e do ToggleGroup com borda (filtros).
 *
 * Dois tamanhos, iguais à escala do Input do DS (o trilho tem a altura do campo e os botões a preenchem,
 * então encaixam exatamente com um input ao lado): `sm` = `h-9` (36px, como o Input `sm`) e `md` (padrão)
 * = `h-10` (40px, como o Input padrão). No "Prazo máximo da janela" usamos `md`, ao lado do número.
 */
export interface SegmentedOption {
  value: string
  label: string
  icon?: LucideIcon
}

export type SegmentedSize = "sm" | "md"

/** Altura do trilho; os botões preenchem (o pai é `items-stretch`). */
const SEGMENTED_RAIL: Record<SegmentedSize, string> = {
  sm: "h-10", // 40px, igual ao Input padrão (casa com um campo ao lado)
  md: "h-11", // 44px, alvo de toque maior
}

function Segmented({
  options,
  value,
  onValueChange,
  size = "md",
  className,
  "aria-label": ariaLabel,
  ...props
}: Omit<React.ComponentProps<"div">, "onChange"> & {
  options: SegmentedOption[]
  value: string
  onValueChange?: (value: string) => void
  size?: SegmentedSize
  "aria-label"?: string
}) {
  return (
    <div
      data-slot="segmented"
      role="radiogroup"
      aria-label={ariaLabel}
      className={cn(
        // Trilho cinza puxado pela cor da marca (identidade): segue --primary (azul, lilás, o que for).
        // `items-stretch`: os botões preenchem a altura do trilho, para encaixar com o campo ao lado.
        "inline-flex items-stretch rounded-2xl bg-[color-mix(in_srgb,var(--muted)_92%,var(--primary)_8%)] p-1",
        SEGMENTED_RAIL[size],
        className
      )}
      {...props}
    >
      {options.map((opt) => {
        const isActive = opt.value === value
        const Icon = opt.icon
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={isActive}
            onClick={() => onValueChange?.(opt.value)}
            className={cn(
              "inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl px-4 text-sm font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none [&_svg]:size-4 [&_svg]:shrink-0",
              isActive ? "bg-background text-foreground shadow-sm" : "text-foreground/70 hover:text-foreground"
            )}
          >
            {Icon && <Icon />}
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}

export { Segmented }

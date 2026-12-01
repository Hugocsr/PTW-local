import * as React from "react"
import { SearchIcon } from "lucide-react"
import { cn } from "cn"

/**
 * Busca do cabeçalho. Recolhida é só a lupa; ao passar o mouse ou receber foco, cresce e vira o campo
 * inteiro (placeholder + atalho) e assim permanece; ao sair o mouse e perder o foco, volta a ser só a lupa.
 * O `overflow-hidden` + a transição de largura revelam o texto conforme o campo abre.
 *
 * Presentacional: `onActivate` abre a busca de verdade (o diálogo ⌘K do app); o atalho continua global.
 */
function SearchField({
  onActivate,
  shortcut,
  placeholder = "Buscar…",
  label = "Buscar",
  className,
  ...props
}: Omit<React.ComponentProps<"button">, "onClick"> & {
  onActivate?: () => void
  /** Dica do atalho (ex.: "⌘ K"); some junto com o placeholder quando recolhido. */
  shortcut?: string
  placeholder?: string
  /** Rótulo acessível, lido sempre (inclusive recolhido). */
  label?: string
}) {
  const [hover, setHover] = React.useState(false)
  const [focus, setFocus] = React.useState(false)
  const expanded = hover || focus
  return (
    <button
      type="button"
      data-slot="search-field"
      data-expanded={expanded ? "" : undefined}
      aria-label={label}
      aria-expanded={expanded}
      onClick={onActivate}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setFocus(true)}
      onBlur={() => setFocus(false)}
      className={cn(
        // Raio igual nos dois estados (rounded-lg): só a largura e as cores animam, sem o morph redondo→quadrado.
        "flex h-10 shrink-0 cursor-pointer items-center gap-2 overflow-hidden rounded-lg border text-muted-foreground transition-[width,border-color,background-color] duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        expanded
          ? "w-64 justify-start border-border bg-background px-3 text-foreground"
          : "w-10 justify-center border-transparent bg-transparent px-0",
        className
      )}
      {...props}
    >
      <SearchIcon className="size-5 shrink-0" aria-hidden />
      {expanded && (
        <>
          <span className="min-w-0 flex-1 truncate text-left text-sm">{placeholder}</span>
          {shortcut && (
            <kbd className="pointer-events-none shrink-0 rounded-md border bg-muted px-1.5 py-0.5 type-data text-muted-foreground">{shortcut}</kbd>
          )}
        </>
      )}
    </button>
  )
}

export { SearchField }

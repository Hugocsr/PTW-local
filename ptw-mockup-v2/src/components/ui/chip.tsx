import * as React from "react"
import { cn } from "cn"
import { XIcon } from "lucide-react"

/**
 * Chip (etiqueta removível): rótulo compacto que a pessoa pode excluir pelo X. Para itens selecionados
 * (equipamentos de um multiselect, pessoas da equipe) e filtros aplicados. Passe `onRemove` para mostrar
 * o X; sem ele, é só uma etiqueta. O X é o único alvo clicável — o chip inteiro não navega.
 */
function Chip({
  className,
  children,
  onRemove,
  removeLabel,
  ...props
}: React.ComponentProps<"span"> & {
  /** Mostra o X; chamado ao remover o chip. */
  onRemove?: () => void
  /** Rótulo acessível do botão de remover (ex.: `Remover ${nome}`). Padrão: "Remover". */
  removeLabel?: string
}) {
  return (
    <span
      data-slot="chip"
      className={cn(
        "inline-flex max-w-full items-center gap-1 rounded-md border border-border bg-surface-well py-1 pl-2.5 text-sm text-foreground",
        onRemove ? "pr-1" : "pr-2.5",
        className
      )}
      {...props}
    >
      <span className="min-w-0 truncate">{children}</span>
      {onRemove && (
        <button
          type="button"
          aria-label={removeLabel ?? "Remover"}
          onClick={onRemove}
          className="inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none [&_svg]:size-3.5"
        >
          <XIcon />
        </button>
      )}
    </span>
  )
}

export { Chip }

import * as React from "react"
import { cn } from "cn"

/**
 * Barra de progresso do DS. Trilho em `muted`, preenchimento na cor de marca (`primary`). Para percentuais
 * de conclusão (ex.: itens do checklist de uma PT respondidos). O valor é limitado a 0–100 e anunciado por
 * `role="progressbar"`. A cor de estado não entra aqui: é progresso, não aprovação/falha.
 */
function Progress({
  className,
  value = 0,
  label,
  ...props
}: Omit<React.ComponentProps<"div">, "children"> & { value?: number; label?: string }) {
  const pct = Math.max(0, Math.min(100, Math.round(value)))
  return (
    <div
      data-slot="progress"
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className={cn("h-2 w-full overflow-hidden rounded-full bg-muted", className)}
      {...props}
    >
      <div className="h-full rounded-full bg-primary transition-[width] duration-300" style={{ width: `${pct}%` }} />
    </div>
  )
}

export { Progress }

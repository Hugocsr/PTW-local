import { useId } from "react"
import { cn } from "@/lib/utils"
import type { Lang } from "@/core/i18n"

/**
 * Bandeiras inline (SVG) para o seletor de idioma: Brasil (pt) e Estados Unidos (en).
 * Decorativas (aria-hidden): o nome do idioma ao lado já dá o significado acessível.
 * Proporção 7:5 (viewBox 28×20); o tamanho vem do `className` do chamador.
 */
export function Flag({ lang, className }: { lang: Lang; className?: string }) {
  const cls = cn("inline-block h-3.5 w-5 shrink-0 rounded-[2px] shadow-[0_0_0_1px_rgba(0,0,0,0.08)]", className)
  return lang === "pt" ? <FlagBR className={cls} /> : <FlagUS className={cls} />
}

function FlagBR({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 20" className={className} role="img" aria-hidden focusable="false">
      <rect width="28" height="20" fill="#009b3a" />
      <path d="M14 3 L25 10 L14 17 L3 10 Z" fill="#fedf00" />
      <circle cx="14" cy="10" r="3.9" fill="#002776" />
    </svg>
  )
}

function FlagUS({ className }: { className?: string }) {
  const id = useId()
  const stripe = 20 / 13
  const red = "#b22234"
  return (
    <svg viewBox="0 0 28 20" className={className} role="img" aria-hidden focusable="false">
      <defs>
        <clipPath id={id}>
          <rect width="28" height="20" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id})`}>
        <rect width="28" height="20" fill="#fff" />
        {[0, 2, 4, 6, 8, 10, 12].map((i) => (
          <rect key={i} y={i * stripe} width="28" height={stripe} fill={red} />
        ))}
        <rect width="11.5" height={7 * stripe} fill="#3c3b6e" />
      </g>
    </svg>
  )
}

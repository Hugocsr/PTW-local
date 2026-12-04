import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

/**
 * The page's fixed action bar (DESIGN.md · faixas até a ponta): stuck to the bottom of the page, its
 * background and top border run edge to edge, its content stays in the page frame. `start` holds the
 * quiet action (Excluir rascunho, Voltar); the right side holds `note` (why the primary waits, the
 * required-field legend) and the buttons, primary last. On a phone it stays short: the note on one line
 * above, then the quiet action and the buttons sharing a row (44 px), wrapping only when they must. The
 * note is rendered once (it may carry the id the primary button points to with aria-describedby). `stop`
 * (Parar) gets its own full-width 56 px row on a phone, as safety asks; from md it is the last button.
 */
export function ActionBar({ start, note, children, stop, safety, className }: { start?: ReactNode; note?: ReactNode; children?: ReactNode; /** A safety act (sign, resume): 44 px at every width and a long label wraps (DESIGN.md · Buttons, exception). */ safety?: boolean; /** Parar: its own full-width 56 px row on a phone, last in the row from md. */ stop?: ReactNode; className?: string }) {
  return (
    <div className={cn("app-page-bleed sticky bottom-0 z-20 mt-auto -mx-4 -mb-8 border-t bg-background px-4 py-3 md:-mx-6 md:px-6 lg:-mx-8 lg:px-8 print:hidden", className)}>
      <div className={cn("mx-auto flex w-full max-w-[var(--page-frame,90rem)] flex-wrap items-center gap-2 [&_button]:min-h-11", !safety && "md:[&_button]:min-h-9")}>
        {start && <div className="flex flex-wrap items-center gap-2">{start}</div>}
        {/* Phone: the note takes its own line above; wider: it sits before the buttons, right-aligned. */}
        {note && <div className="order-first min-w-0 basis-full type-meta sm:order-none sm:ml-auto sm:basis-auto sm:max-w-md sm:text-right">{note}</div>}
        <div className={cn("ml-auto flex flex-wrap items-center justify-end gap-2 empty:hidden", note && "sm:ml-0", safety && "[&_button]:h-auto [&_button]:whitespace-normal [&_button]:py-2")}>{children}</div>
        {stop && <div className="basis-full md:basis-auto max-md:[&_button]:min-h-14 max-md:[&_button]:w-full max-md:[&_button]:type-alarm">{stop}</div>}
      </div>
    </div>
  )
}

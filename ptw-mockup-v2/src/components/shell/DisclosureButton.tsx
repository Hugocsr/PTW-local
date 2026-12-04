import type { ComponentProps } from "react"
import { ChevronDownIcon } from "lucide-react"
import { CollapsibleContent } from "@/components/ui/collapsible"
import { cn } from "@/lib/utils"

/**
 * The heading of a foldable block, all of it clickable (use as `<CollapsibleTrigger asChild>`): the block's
 * own heading as children, then the chevron at the end. No border and no fill at rest; on hover the clickable
 * area gets the light gray of the Dashboard's foldable headings (bg-muted/40). The chevron is 20 px in text color. Down when closed, up when open. Give it a
 * negative margin with the same padding to make the card's padding clickable too (auto width: it fills the row,
 * margins included; never w-full, which would leave it short by the margins).
 */
export function DisclosureButton({ open, className, children, ...rest }: ComponentProps<"button"> & { open: boolean }) {
  return (
    <button type="button" {...rest}
      className={cn("flex cursor-pointer items-center gap-2 rounded-2xl text-left transition-colors hover:bg-muted/40 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring", className)}>
      {children}
      <ChevronDownIcon className={cn("size-5 shrink-0 text-foreground transition-transform motion-reduce:transition-none", open && "rotate-180")} aria-hidden />
    </button>
  )
}

/**
 * The foldable part under a `DisclosureButton`: slides open and shut (height animation of the DS, ~200 ms); no
 * motion when the system asks for reduced motion.
 */
export function DisclosureContent({ className, ...rest }: ComponentProps<typeof CollapsibleContent>) {
  return <CollapsibleContent {...rest} className={cn("overflow-hidden data-[state=closed]:animate-collapsible-up data-[state=open]:animate-collapsible-down motion-reduce:animate-none", className)} />
}

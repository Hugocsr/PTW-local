import { useState, type ReactNode } from "react"
import { InfoIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"

/**
 * SPEC 006: an ⓘ whose text opens on hover, on keyboard focus and on tap (a Radix tooltip never opens on
 * touch, so this is a popover driven by hover too). Esc closes.
 */
export function InfoTip({ label, icon, children }: { label: string; icon?: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button type="button" variant="ghost" size="icon" aria-label={label} className="size-11 shrink-0 text-muted-foreground hover:text-foreground md:size-8"
          onPointerEnter={(e) => { if (e.pointerType === "mouse") setOpen(true) }} onPointerLeave={(e) => { if (e.pointerType === "mouse") setOpen(false) }} onFocus={() => setOpen(true)} onBlur={() => setOpen(false)}
          // A tap focuses and clicks: keep it open (Radix would toggle it shut); a tap outside or Esc closes.
          onClick={(e) => { e.preventDefault(); setOpen(true) }}>
          {icon ?? <InfoIcon />}
        </Button>
      </PopoverTrigger>
      <PopoverContent side="bottom" align="start" collisionPadding={16} onOpenAutoFocus={(e) => e.preventDefault()} onCloseAutoFocus={(e) => e.preventDefault()}
        className="w-72 p-3 type-body text-sm" role="tooltip">{children}</PopoverContent>
    </Popover>
  )
}

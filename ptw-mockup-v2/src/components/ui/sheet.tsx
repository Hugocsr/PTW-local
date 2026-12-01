import * as React from "react"
import { cn } from "cn"
import { Dialog as SheetPrimitive } from "radix-ui"

import { Button } from "@/components/ui/button"
import { XIcon, Maximize2Icon, Minimize2Icon } from "lucide-react"

// Largura por tamanho (lados esquerdo/direito). "Expandir" leva ao maior.
// Escala folgada: pequeno 512 · médio 672 · grande 896 · expandido 1152 (sempre no máx. 3/4 da viewport).
const SHEET_SIZE: Record<"sm" | "md" | "lg", string> = {
  sm: "data-[side=left]:sm:max-w-lg data-[side=right]:sm:max-w-lg",
  md: "data-[side=left]:sm:max-w-2xl data-[side=right]:sm:max-w-2xl",
  lg: "data-[side=left]:sm:max-w-4xl data-[side=right]:sm:max-w-4xl",
}
const SHEET_EXPANDED = "data-[side=left]:sm:max-w-6xl data-[side=right]:sm:max-w-6xl"

function Sheet({ ...props }: React.ComponentProps<typeof SheetPrimitive.Root>) {
  return <SheetPrimitive.Root data-slot="sheet" {...props} />
}

function SheetTrigger({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Trigger>) {
  return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />
}

function SheetClose({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Close>) {
  return <SheetPrimitive.Close data-slot="sheet-close" {...props} />
}

function SheetPortal({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Portal>) {
  return <SheetPrimitive.Portal data-slot="sheet-portal" {...props} />
}

function SheetOverlay({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Overlay>) {
  return (
    <SheetPrimitive.Overlay
      data-slot="sheet-overlay"
      className={cn(
        "fixed inset-0 z-50 bg-[oklch(0.2_0.02_265/0.32)] duration-100 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0",
        className
      )}
      {...props}
    />
  )
}

function SheetContent({
  className,
  children,
  side = "right",
  size = "sm",
  showCloseButton = true,
  expandable = false,
  expanded = false,
  onExpandedChange,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Content> & {
  side?: "top" | "right" | "bottom" | "left"
  size?: "sm" | "md" | "lg"
  showCloseButton?: boolean
  expandable?: boolean
  expanded?: boolean
  onExpandedChange?: (expanded: boolean) => void
}) {
  const horizontal = side === "left" || side === "right"
  return (
    <SheetPortal>
      <SheetOverlay />
      <SheetPrimitive.Content
        data-slot="sheet-content"
        data-side={side}
        className={cn(
          "fixed z-50 flex flex-col gap-4 bg-popover bg-clip-padding text-sm text-popover-foreground shadow-lg transition duration-200 ease-in-out data-[side=bottom]:inset-x-0 data-[side=bottom]:bottom-0 data-[side=bottom]:h-auto data-[side=bottom]:border-t data-[side=left]:inset-y-0 data-[side=left]:left-0 data-[side=left]:h-full data-[side=left]:w-3/4 data-[side=left]:border-r data-[side=right]:inset-y-0 data-[side=right]:right-0 data-[side=right]:h-full data-[side=right]:w-3/4 data-[side=right]:border-l data-[side=top]:inset-x-0 data-[side=top]:top-0 data-[side=top]:h-auto data-[side=top]:border-b data-open:animate-in data-open:fade-in-0 data-[side=bottom]:data-open:slide-in-from-bottom-10 data-[side=left]:data-open:slide-in-from-left-10 data-[side=right]:data-open:slide-in-from-right-10 data-[side=top]:data-open:slide-in-from-top-10 data-closed:animate-out data-closed:fade-out-0 data-[side=bottom]:data-closed:slide-out-to-bottom-10 data-[side=left]:data-closed:slide-out-to-left-10 data-[side=right]:data-closed:slide-out-to-right-10 data-[side=top]:data-closed:slide-out-to-top-10",
          horizontal && (expanded ? SHEET_EXPANDED : SHEET_SIZE[size]),
          className
        )}
        {...props}
      >
        {children}
        {(showCloseButton || (expandable && horizontal)) && (
          <div className="absolute top-2 right-2 flex items-center gap-1">
            {expandable && horizontal && (
              <Button
                variant="ghost"
                size="icon-sm"
                className="size-11 md:size-9"
                onClick={() => onExpandedChange?.(!expanded)}
                aria-label={expanded ? "Recolher gaveta" : "Expandir gaveta"}
                aria-pressed={expanded}
              >
                {expanded ? <Minimize2Icon /> : <Maximize2Icon />}
              </Button>
            )}
            {showCloseButton && (
              <SheetPrimitive.Close data-slot="sheet-close" asChild>
                <Button variant="ghost" size="icon-sm" className="size-11 md:size-9" aria-label="Fechar">
                  <XIcon />
                  <span className="sr-only">Fechar</span>
                </Button>
              </SheetPrimitive.Close>
            )}
          </div>
        )}
      </SheetPrimitive.Content>
    </SheetPortal>
  )
}

function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-header"
      className={cn("flex flex-col gap-2 p-4", className)}
      {...props}
    />
  )
}

function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-footer"
      className={cn("mt-auto flex flex-col gap-2 p-4", className)}
      {...props}
    />
  )
}

function SheetTitle({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Title>) {
  return (
    <SheetPrimitive.Title
      data-slot="sheet-title"
      className={cn(
        "font-heading text-lg leading-6 font-semibold tracking-[-0.015em] text-foreground",
        className
      )}
      {...props}
    />
  )
}

function SheetDescription({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Description>) {
  return (
    <SheetPrimitive.Description
      data-slot="sheet-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  )
}

export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
}

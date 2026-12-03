import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Slot } from "radix-ui"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 cursor-pointer items-center justify-center rounded-md border border-transparent bg-clip-padding text-sm font-semibold whitespace-nowrap transition-all outline-none select-none focus-ring active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      // Variantes (DESIGN.md · Botões): uma ação preenchida na cor de marca por região; o vermelho é só estado.
      variant: {
        // Primária — ação preenchida na cor de marca (azul).
        default: "bg-primary text-primary-foreground shadow-xs hover:bg-primary-hover active:translate-y-px disabled:shadow-none disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100",
        // Secundária — a MESMA cor do primário, só que suave: fundo clarinho e texto escuro da própria
        // primária (não a cor de destaque). Primário cheio + secundário suave leem como um par de uma cor só.
        secondary:
          "bg-[color-mix(in_oklch,var(--primary)_12%,white)] text-[color-mix(in_oklch,var(--primary),black_18%)] hover:bg-[color-mix(in_oklch,var(--primary)_20%,white)] aria-expanded:bg-[color-mix(in_oklch,var(--primary)_12%,white)] aria-expanded:text-[color-mix(in_oklch,var(--primary),black_18%)] disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100 dark:border-[color-mix(in_oklch,var(--primary),transparent_55%)] dark:bg-[oklch(0.31_0.1_257)] dark:text-[oklch(0.9_0.07_257)] dark:disabled:bg-muted dark:disabled:text-muted-foreground",
        // Terciária — fundo branco com borda cinza.
        outline:
          "border-border-strong bg-background text-secondary-foreground hover:bg-surface-canvas hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground disabled:border-transparent disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100 dark:border-[oklch(1_0_0_/_28%)] dark:bg-input/30 dark:hover:bg-input/50 dark:disabled:bg-muted/50",
        ghost:
          "hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:hover:bg-muted/50",
        link: "text-primary underline-offset-4 hover:underline dark:text-[color-mix(in_oklch,var(--primary),white_40%)]",
        // Destrutivo sólido (Parar, remover) — vermelho de estado.
        stop: "bg-destructive text-white hover:bg-destructive-text disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100 dark:bg-[oklch(0.52_0.2_25)] dark:hover:bg-[oklch(0.46_0.2_25)] dark:disabled:bg-muted dark:disabled:text-muted-foreground",
        // Destrutivo discreto — contorno vermelho sobre branco.
        destructive:
          "border-destructive bg-background text-destructive-text hover:bg-st-stop-surface disabled:border-transparent disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100 dark:bg-[oklch(0.26_0.08_25)] dark:text-[oklch(0.85_0.12_25)] dark:hover:bg-[oklch(0.3_0.09_25)] dark:disabled:bg-muted dark:disabled:text-muted-foreground",
        // Destrutivo só-ícone — sem borda, tinta vermelha de estado, fundo vermelho suave no hover. Para remover em linha.
        "ghost-destructive":
          "text-destructive-text hover:bg-st-stop-surface hover:text-destructive-text aria-expanded:bg-st-stop-surface disabled:text-muted-foreground disabled:opacity-100 dark:text-[oklch(0.85_0.12_25)] dark:hover:bg-[oklch(0.3_0.09_25)] dark:disabled:text-muted-foreground",
      },
      // Tamanhos (altura fixa): large 44 · padrão 40 · pequeno 36 · xs 32 (denso). Ícone acompanha a altura.
      size: {
        lg: "h-11 gap-2 px-5 has-data-[icon=inline-end]:pr-3.5 has-data-[icon=inline-start]:pl-3.5",
        default:
          "h-10 gap-2 px-4 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3",
        sm: "h-9 gap-1.5 px-3 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
        xs: "h-8 gap-1.5 rounded-[min(var(--radius-md),10px)] px-2.5 text-[0.8125rem] leading-4 in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 [&_svg:not([class*='size-'])]:size-3.5",
        icon: "size-10",
        "icon-xs":
          "size-8 rounded-[min(var(--radius-md),10px)] in-data-[slot=button-group]:rounded-lg [&_svg:not([class*='size-'])]:size-3.5",
        "icon-sm": "size-9 in-data-[slot=button-group]:rounded-lg",
        "icon-lg": "size-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }

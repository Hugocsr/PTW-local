import * as React from "react"
import { cn } from "cn"
import { RadioGroup as RadioGroupPrimitive } from "radix-ui"
import { CheckIcon, CircleIcon } from "lucide-react"

function RadioGroup({
  className,
  ...props
}: React.ComponentProps<typeof RadioGroupPrimitive.Root>) {
  return (
    <RadioGroupPrimitive.Root
      data-slot="radio-group"
      className={cn("grid gap-3", className)}
      {...props}
    />
  )
}

function RadioGroupItem({
  className,
  ...props
}: React.ComponentProps<typeof RadioGroupPrimitive.Item>) {
  return (
    <RadioGroupPrimitive.Item
      data-slot="radio-group-item"
      className={cn(
        "peer relative flex aspect-square size-4 shrink-0 cursor-pointer items-center justify-center rounded-full border border-input text-primary transition-colors outline-none group-has-disabled/field:opacity-50 after:absolute after:-inset-x-3 after:-inset-y-2 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:bg-input/30 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 data-checked:border-primary",
        className
      )}
      {...props}
    >
      <RadioGroupPrimitive.Indicator
        data-slot="radio-group-indicator"
        className="relative flex items-center justify-center"
      >
        <CircleIcon className="size-2 fill-primary stroke-primary" />
      </RadioGroupPrimitive.Indicator>
    </RadioGroupPrimitive.Item>
  )
}

/* ---------- variação "check" (seleção em linha, desmarca ao reclicar) ---------- */

const RadioGroupCheckContext = React.createContext<{ value?: string; onValueChange?: (value: string) => void }>({})

/**
 * Variação de check do radio: uma lista onde a linha inteira é a opção, o marcador é um círculo que vira um
 * check quando escolhido e reclicar o item marcado volta para "nenhum" (desmarca). O `RadioGroupItem` padrão
 * (bolinha, sem desmarcar) continua igual; esta é a forma usada no modal de escolha de modelo da Nova PT.
 * Herda roving tabindex e navegação por setas do Radix. Controlada: passe `value` ("" = nenhum) e
 * `onValueChange`. Não força layout — o container decide (ex.: `flex flex-col divide-y`).
 */
function RadioGroupCheck({
  className,
  value,
  onValueChange,
  ...props
}: React.ComponentProps<typeof RadioGroupPrimitive.Root>) {
  return (
    <RadioGroupCheckContext.Provider value={{ value: value as string | undefined, onValueChange: onValueChange as ((v: string) => void) | undefined }}>
      <RadioGroupPrimitive.Root data-slot="radio-group-check" value={value} onValueChange={onValueChange} className={className} {...props} />
    </RadioGroupCheckContext.Provider>
  )
}

function RadioGroupCheckItem({
  value,
  className,
  children,
  onClick,
  ...props
}: React.ComponentProps<typeof RadioGroupPrimitive.Item> & { value: string }) {
  const ctx = React.useContext(RadioGroupCheckContext)
  const checked = ctx.value === value
  return (
    <RadioGroupPrimitive.Item
      data-slot="radio-group-check-item"
      value={value}
      // Reclicar o item já marcado desmarca (volta para "nenhum"): o Radix não muda ao reclicar o mesmo valor.
      onClick={(e) => { if (checked) ctx.onValueChange?.(""); onClick?.(e) }}
      className={cn(
        "group/rgc relative flex w-full cursor-pointer items-start gap-3 text-left transition-colors outline-none hover:bg-muted/50 focus-visible:bg-muted/50",
        // Marcado: fundo suave e um tracinho na cor de marca na lateral esquerda.
        "data-[state=checked]:bg-primary/5 data-[state=checked]:hover:bg-primary/5 data-[state=checked]:before:absolute data-[state=checked]:before:inset-y-0 data-[state=checked]:before:left-0 data-[state=checked]:before:w-[3px] data-[state=checked]:before:bg-primary",
        "disabled:pointer-events-none disabled:opacity-50",
        className
      )}
      {...props}
    >
      {/* Marcador: círculo que vira cheio com um check quando o item está marcado. */}
      <span aria-hidden className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border border-input bg-background transition-colors group-data-[state=checked]/rgc:border-primary group-data-[state=checked]/rgc:bg-primary group-data-[state=checked]/rgc:text-primary-foreground">
        <CheckIcon className="size-3 opacity-0 transition-opacity group-data-[state=checked]/rgc:opacity-100" strokeWidth={3} />
      </span>
      {children}
    </RadioGroupPrimitive.Item>
  )
}

export { RadioGroup, RadioGroupItem, RadioGroupCheck, RadioGroupCheckItem }

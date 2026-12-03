import { useMemo, useState } from "react"
import { ChevronsUpDownIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { ComboboxOption, ComboboxSearch, comboTriggerClass, SEARCH_THRESHOLD } from "@/components/ui/combobox"
import { cn } from "@/lib/utils"
import { useT } from "@/components/shell/i18n"

export interface SearchOption { id: string; label: string; detail?: string }

/**
 * Combobox de escolha única (DS): um gatilho do tamanho de um campo, que abre a lista num Popover.
 * Escolher a opção atual de novo limpa, como um interruptor. A busca aparece só acima de 8 itens
 * (`SEARCH_THRESHOLD`); abaixo disso a lista inteira já cabe. Compõe as peças de `ui/combobox`, as
 * mesmas que a story `Components/Combobox` documenta.
 */
export function SearchSelect({ id, options, value, onChange, placeholder, ariaLabel, invalid, className }: {
  id?: string
  options: SearchOption[]
  value: string | undefined
  onChange: (id: string | undefined) => void
  placeholder?: string
  ariaLabel: string
  invalid?: boolean
  className?: string
}) {
  const { t } = useT()
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState("")
  const chosen = options.find((o) => o.id === value)
  const ph = placeholder ?? t("ss.searchChoose")
  const search = options.length > SEARCH_THRESHOLD
  const list = useMemo(
    () => (search && q ? options.filter((o) => `${o.label} ${o.detail ?? ""}`.toLowerCase().includes(q.toLowerCase())) : options),
    [search, q, options]
  )
  return (
    <Popover open={open} onOpenChange={(o) => { setOpen(o); if (!o) setQ("") }}>
      <PopoverTrigger asChild>
        <Button id={id} type="button" variant="outline" role="combobox" aria-expanded={open} aria-label={chosen ? `${ariaLabel}: ${chosen.label}` : ariaLabel} aria-invalid={invalid}
          className={cn(comboTriggerClass, className)}>
          <span className={cn("min-w-0 flex-1 break-words", !chosen && "text-muted-foreground")}>{chosen ? chosen.label : ph}</span>
          <ChevronsUpDownIcon className="shrink-0 text-muted-foreground" aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" collisionPadding={16} className="w-(--radix-popover-trigger-width) min-w-72 max-w-[calc(100vw-2rem)] p-2">
        <div className="flex flex-col gap-2">
          {search && <ComboboxSearch value={q} onChange={setQ} placeholder={t("ss.search")} ariaLabel={t("ss.searchIn", { label: ariaLabel })} clearLabel={t("ss.clearSearch")} />}
          <div role="listbox" className="flex max-h-64 flex-col gap-1 overflow-y-auto">
            {list.length === 0 && <p className="px-2 py-6 text-center type-meta">{t("ss.nothingFound")}</p>}
            {list.map((o) => (
              <ComboboxOption key={o.id} checked={o.id === value} onSelect={() => { onChange(o.id === value ? undefined : o.id); setOpen(false) }}>
                <span className="break-words">{o.label}</span>
                {o.detail && <span className="type-meta break-words">{o.detail}</span>}
              </ComboboxOption>
            ))}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}

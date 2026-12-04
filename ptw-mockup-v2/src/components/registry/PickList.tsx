import { useId, useMemo, useState } from "react"
import { ChevronsUpDownIcon, XIcon, type LucideIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { RequiredMark } from "@/components/ui/required"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { ComboboxActions, ComboboxOption, ComboboxSearch, comboTriggerClass, SEARCH_THRESHOLD } from "@/components/ui/combobox"
import { cn } from "@/lib/utils"
import { TONE_BLOCK, TONE_TEXT, type StatusTone } from "@/components/shell/Status"
import { useT } from "@/components/shell/i18n"

export interface PickOption {
  id: string
  label: string
  /** Where it sits (a location's parents): a second, quieter line, so the name itself never gets cut. */
  detail?: string
  /** A short state to flag, e.g. "Em revisão". */
  note?: string
  /** Tone of `note` (default attention). */
  noteTone?: StatusTone
  icon?: LucideIcon
}

function OptionText({ o }: { o: PickOption }) {
  return (
    <>
      <span className="break-words">{o.label}{o.note && <span className={cn("type-meta", TONE_TEXT[o.noteTone ?? "attention"])}> · {o.note}</span>}</span>
      {o.detail && <span className="type-meta break-words">{o.detail}</span>}
    </>
  )
}

/**
 * Combobox de escolha múltipla (DS): o gatilho mostra a contagem ("4 de 4", não cresce ao marcar) e
 * abre a lista com as opções marcáveis (bolinha do multi); os escolhidos ficam como chips numa lista
 * abaixo (um por linha, fáceis de contar e sem rótulo cortado). A busca aparece só acima de 8 itens.
 * Compõe as peças de `ui/combobox`, as mesmas que a story `Components/Combobox` documenta.
 */
export function PickList({
  options, value, onChange, label, required, addLabel, empty, help, invalid, invalidTone = "stop", ariaLabel, disabled, describedBy,
}: {
  options: PickOption[]
  value: string[]
  onChange: (ids: string[]) => void
  /** Rótulo do campo (gramática do DS, `type-field`): fica acima do gatilho e é ligado a ele por `htmlFor`. */
  label?: string
  /** Campo obrigatório: asterisco vermelho (`RequiredMark`) após o rótulo. */
  required?: boolean
  addLabel?: string
  empty: string
  /** Texto de ajuda do campo: vem logo abaixo do gatilho, antes dos chips escolhidos (gramática do DS). */
  help?: string
  invalid?: boolean
  /** Tom do bloco vazio quando inválido: vermelho (`stop`) por padrão; `attention` (âmbar) enquanto edita o rascunho, pois o alarme vermelho fica para a tentativa de ativar. */
  invalidTone?: StatusTone
  ariaLabel: string
  disabled?: boolean
  /** Id of the message that says what is wrong (aria-describedby on the group). */
  describedBy?: string
}) {
  const { t } = useT()
  const triggerId = useId()
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState("")
  // Ids em saída (animação de remoção): o chip segue renderizado até a transição terminar.
  const [removing, setRemoving] = useState<Set<string>>(() => new Set())
  const add = addLabel ?? t("pl.add")
  const chosen = value.map((id) => options.find((o) => o.id === id)).filter((o): o is PickOption => !!o)
  const toggle = (id: string) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id])
  // Remoção animada: marca o id como saindo, espera a transição (200 ms) e só então tira do valor.
  const removeChip = (id: string) => {
    if (removing.has(id)) return
    setRemoving((s) => new Set(s).add(id))
    window.setTimeout(() => {
      onChange(value.filter((x) => x !== id))
      setRemoving((s) => { const n = new Set(s); n.delete(id); return n })
    }, 200)
  }
  const search = options.length > SEARCH_THRESHOLD
  const list = useMemo(
    () => (search && q ? options.filter((o) => `${o.label} ${o.detail ?? ""}`.toLowerCase().includes(q.toLowerCase())) : options),
    [search, q, options]
  )

  return (
    <div className="@container flex flex-col gap-2 md:max-w-sm" role="group" aria-label={ariaLabel} aria-describedby={describedBy} data-field-error={invalid ? "" : undefined}>
      {/* Rótulo do campo colado ao gatilho (mesmo padrão de "Descrição da versão"). */}
      {/* Label flex com gap-2 (como FieldLabel do DS): o RequiredMark usa -ml-1 e precisa desse gap pra não colar no texto. */}
      {label && <Label htmlFor={triggerId} className="contents"><span className="type-field flex w-fit items-center gap-2 text-foreground">{label}{required && <RequiredMark />}</span></Label>}
      {/* Gatilho no topo (não desce conforme a lista cresce) e, no celular, de ponta a ponta. Mostra a
          contagem "4 de 4"; a borda fica primária quando abre (igual à do Input "Descrição da versão"). */}
      <Popover open={open} onOpenChange={(o) => { setOpen(o); if (!o) setQ("") }}>
        <PopoverTrigger asChild>
          <Button id={triggerId} type="button" variant="outline" role="combobox" aria-expanded={open} disabled={disabled || options.length === 0}
            className={comboTriggerClass}>
            <span className="min-w-0 flex-1 break-words">{add}<span className="type-meta tabular-nums"> · {t("pl.countOf", { n: value.length, total: options.length })}</span></span>
            <ChevronsUpDownIcon className="shrink-0 text-muted-foreground" aria-hidden />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" collisionPadding={16} className="w-(--radix-popover-trigger-width) min-w-72 max-w-[calc(100vw-2rem)] p-2">
          <div className="flex flex-col gap-2">
            {search && <ComboboxSearch value={q} onChange={setQ} placeholder={t("ss.search")} ariaLabel={t("ss.searchIn", { label: ariaLabel })} clearLabel={t("ss.clearSearch")} />}
            <div role="listbox" aria-multiselectable className="flex max-h-64 flex-col gap-1 overflow-y-auto">
              {list.length === 0 && <p className="px-2 py-6 text-center type-meta">{t("ss.nothingFound")}</p>}
              {list.map((o) => (
                <ComboboxOption key={o.id} multi checked={value.includes(o.id)} icon={o.icon} onSelect={() => toggle(o.id)}>
                  <OptionText o={o} />
                </ComboboxOption>
              ))}
            </div>
            {/* "Marcar todos / Limpar" no rodapé (separador + esquerda/direita), em todos os comboboxes. */}
            <ComboboxActions
              selectAllLabel={t("pl.selectAll")} clearLabel={t("pl.clear")}
              onSelectAll={() => onChange(options.map((o) => o.id))}
              onClear={() => onChange([])} clearDisabled={value.length === 0}
            />
          </div>
        </PopoverContent>
      </Popover>

      {/* Ajuda do campo: logo abaixo do input, antes dos itens escolhidos (padrão do DS). */}
      {help && <p className="type-meta">{help}</p>}

      {chosen.length === 0 ? (
        empty && <div className={cn("rounded-md border border-dashed px-3 py-2 type-meta", invalid && TONE_BLOCK[invalidTone])}>{empty}</div>
      ) : (
        // Cada escolhido é um chip numa lista (um por linha: fácil de contar e nenhum rótulo cortado).
        // Pílula arredondada: ocupa a linha toda no celular; do tablet pra cima encolhe até o nome.
        <ul className="flex flex-col items-start">
          {chosen.map((o) => {
            // Saída suave: o item colapsa a altura (grid-rows 1fr→0fr) e a margem junto, enquanto a pílula
            // esmaece e encolhe. Os de baixo sobem na transição, sem salto. motion-reduce desliga o efeito.
            const leaving = removing.has(o.id)
            return (
              <li key={o.id} className={cn(
                "grid self-stretch transition-[grid-template-rows,opacity,margin-top] duration-200 ease-out motion-reduce:transition-none md:self-start",
                "mt-2 first:mt-0",
                leaving ? "mt-0 grid-rows-[0fr] opacity-0" : "grid-rows-[1fr] opacity-100",
              )}>
                <div className="min-h-0 overflow-hidden">
                  <div className={cn(
                    "flex min-w-0 max-w-full items-center gap-2 rounded-full border bg-surface-canvas py-1 pr-1 pl-3.5 type-body transition-[transform,border-color,background-color] duration-200 ease-out",
                    leaving ? "scale-95 border-transparent" : "border-border hover:border-border-hover hover:bg-surface-well",
                  )}>
                    {o.icon && <o.icon className="size-4 shrink-0 text-muted-foreground" />}
                    <span className="flex min-w-0 flex-1 flex-col"><OptionText o={o} /></span>
                    {/* X compacto como o do componente Chip do DS: mantém a pílula na altura de chip, não de campo. */}
                    <button type="button" aria-label={t("pl.remove", { label: o.label })} disabled={disabled} onClick={() => removeChip(o.id)}
                      className="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground active:scale-90 focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4">
                      <XIcon aria-hidden />
                    </button>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

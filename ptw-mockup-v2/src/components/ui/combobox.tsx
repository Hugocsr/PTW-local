import { type ReactNode } from "react"
import { SearchIcon, XIcon, CheckIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"
import { cn } from "cn"

/**
 * Combobox do DS: seleção a partir de uma lista num Popover. `SearchSelect` (um) e `PickList`
 * (vários) compõem estas peças, e a story `Components/Combobox` documenta as mesmas — uma fonte só.
 *
 * Regras do DS, no componente e não só na prosa:
 * - a **busca só aparece acima de 8 itens** (`SEARCH_THRESHOLD`): abaixo disso a lista inteira já cabe;
 * - a busca usa `InputGroup` de **fundo branco** (não parece desabilitada);
 * - o gatilho **espelha o Input** do DS (mesma borda, mesmo branco, só a borda muda no hover) e fica
 *   com a **borda primária** quando abre;
 * - a opção mostra o estado com uma **marca** (quadrado marcável no multi, check no simples).
 */
export const SEARCH_THRESHOLD = 8

/** Classe do gatilho: igual ao Input do DS (40px, `border-input`, branco), borda primária ao abrir. */
export const comboTriggerClass =
  "h-auto min-h-11 w-full min-w-0 justify-start gap-2 rounded-md border-input bg-surface-row px-3 py-2 text-left text-base font-normal whitespace-normal hover:border-border-hover hover:bg-surface-row aria-expanded:bg-surface-row aria-expanded:text-foreground data-[state=open]:border-primary md:min-h-10 md:text-sm"

/** Campo de busca do Combobox: InputGroup de fundo branco, lupa à esquerda e limpar à direita. */
export function ComboboxSearch({ value, onChange, placeholder, ariaLabel, clearLabel }: {
  value: string
  onChange: (v: string) => void
  placeholder: string
  ariaLabel: string
  clearLabel: string
}) {
  return (
    <InputGroup>
      <InputGroupAddon align="inline-start"><SearchIcon /></InputGroupAddon>
      <InputGroupInput value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={ariaLabel} autoFocus />
      {value && (
        <InputGroupAddon align="inline-end">
          <InputGroupButton size="icon-xs" aria-label={clearLabel} onClick={() => onChange("")}><XIcon /></InputGroupButton>
        </InputGroupAddon>
      )}
    </InputGroup>
  )
}

/**
 * Uma opção da lista. `multi` troca o check por um quadrado marcável (bolinha do multi-select);
 * `icon` é o ícone do tipo (local/ativo), à esquerda do rótulo. O rótulo pode ser texto ou um bloco
 * com detalhe/estado (`children`).
 */
export function ComboboxOption({ checked, multi, icon: Icon, children, onSelect, disabled }: {
  checked: boolean
  multi?: boolean
  icon?: React.ComponentType<{ className?: string }>
  children: ReactNode
  onSelect: () => void
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      role="option"
      aria-selected={checked}
      disabled={disabled}
      // Não roubar o foco ao clicar: o foco fica na busca e o navegador não rola a página
      // para trazer o botão à vista (era isso que fazia a tela "pular" ao marcar/desmarcar).
      onMouseDown={(e) => e.preventDefault()}
      onClick={onSelect}
      className="flex min-h-11 w-full items-center gap-2.5 rounded-md px-2 py-2 text-left type-body transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 md:min-h-10"
    >
      {multi ? (
        <span className={cn("flex size-4 shrink-0 items-center justify-center rounded-[4px] border transition-colors", checked ? "border-primary bg-primary text-primary-foreground" : "border-input")}>
          {checked && <CheckIcon className="size-3" />}
        </span>
      ) : (
        <CheckIcon className={cn("size-4 shrink-0 text-primary", checked ? "opacity-100" : "opacity-0")} />
      )}
      {Icon && <Icon className="size-4 shrink-0 text-muted-foreground" />}
      <span className="flex min-w-0 flex-1 flex-col">{children}</span>
    </button>
  )
}

/**
 * Rodapé de ações do multi-select: abaixo da lista, separado por uma borda de ponta a ponta —
 * "Marcar todos" à esquerda e "Limpar" à direita. São botões terciários do DS (sem sublinhado no
 * hover; o hover é o do botão), e o Limpar só fica apagado quando está de fato desabilitado.
 * `onMouseDown` previne o foco (evita o scroll da página ao clicar).
 */
export function ComboboxActions({ selectAllLabel, clearLabel, onSelectAll, onClear, clearDisabled }: {
  selectAllLabel: string
  clearLabel: string
  onSelectAll: () => void
  onClear: () => void
  clearDisabled?: boolean
}) {
  return (
    <div className="-mx-2 -mb-2 mt-2 flex items-center justify-between gap-2 border-t border-border px-2 py-2.5">
      <Button type="button" variant="ghost" size="sm" onMouseDown={(e) => e.preventDefault()} onClick={onSelectAll}>{selectAllLabel}</Button>
      <Button type="button" variant="ghost" size="sm" onMouseDown={(e) => e.preventDefault()} disabled={clearDisabled} onClick={onClear}>{clearLabel}</Button>
    </div>
  )
}

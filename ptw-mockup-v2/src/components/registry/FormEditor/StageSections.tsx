/** The sections of one stage, and the editor of a section. */
import { useContext, useState } from "react"
import { ArrowDownIcon, ArrowUpIcon, ClipboardListIcon, CopyIcon, EyeIcon, OctagonXIcon, QuoteIcon, PlusIcon, TextIcon, Trash2Icon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { useRegistry } from "@/registry/store"
import { uuidv7 } from "@/lib/id"
import { ConfirmDialog, StageGroupHeading } from "../common"
import { SourceContext, SourceDisclosure } from "../origem"
import type { FormItem, FormItemKind, FormSection, FormSpec, TemplateContent } from "@/registry/types"
import { TONE_TEXT } from "@/components/shell/Status"
import { ItemEditor } from "./ItemEditor"
import type { SetTpl } from "./shared"
import { InlineName, KINDS, KindIcon, blockCount, conditionText, insertAt, itemMeta, move, newItem, removedToast } from "./shared"
import { useVisualOffered } from "@/features/visual-analysis"

/**
 * Botão só-ícone com tooltip. Ícone sem rótulo visível sempre vem com dica (hover/foco) além do
 * `aria-label`, para que a ação seja legível a mouse, teclado e leitor de tela. Padrão do DS: use este
 * componente em toda ação só-ícone do editor (subir, descer, duplicar, remover).
 */
function IconAction({ label, children, ...rest }: { label: string } & Omit<React.ComponentProps<typeof Button>, "aria-label">) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="ghost" size="icon" className="size-11 md:size-9" aria-label={label} {...rest}>{children}</Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

/** The sections filled in one stage, edited inside that stage's card in the Fluxo editor. */
export function StageSections({ tpl, set, stageId, stageName }: { tpl: TemplateContent; set: SetTpl; stageId: string; stageName: string }) {
  const form: FormSpec = tpl.form ?? { sections: [] }
  const setForm = (sections: FormSection[]) => set({ form: { ...tpl.form, sections } })
  /** A section without a stage (from the database or a file) is shown, and filled, with the first stage. */
  const inStage = (s: FormSection, id: string) => s.stageId === id || (s.stageId === undefined && id === tpl.stages[0]?.id)
  const mine = form.sections.filter((s) => inStage(s, stageId))
  /** Questions a condition may point at: those that come earlier (stage order, then section order). */
  const ordered = tpl.stages.flatMap((st) => form.sections.filter((s) => inStage(s, st.id))).flatMap((s) => s.items)
  const sourcesBefore = (itemId: string): FormItem[] => {
    const k = ordered.findIndex((i) => i.id === itemId)
    return ordered.slice(0, k < 0 ? ordered.length : k).filter((i) => i.kind === "marcacao" || i.kind === "verificacao")
  }
  // Nova seção nasce com nome ("Nova seção") e no topo das seções desta etapa, junto do botão "+ Seção";
  // dali a pessoa renomeia e reposiciona com as setas.
  const addSection = () => {
    const next: FormSection = { id: uuidv7(), title: "Nova seção", stageId, items: [] }
    const at = form.sections.findIndex((s) => inStage(s, stageId))
    setForm(at < 0 ? [...form.sections, next] : insertAt(form.sections, at, next))
  }
  return (
    <>
      {/* The group's heading row carries its "+ Seção" (DESIGN.md: section action on the right). */}
      <StageGroupHeading icon={ClipboardListIcon} label="Preencher">
        {mine.length > 0 && <span className="type-meta tabular-nums">{mine.length} {mine.length === 1 ? "seção" : "seções"} · {mine.reduce((n, s) => n + s.items.length, 0)} {mine.reduce((n, s) => n + s.items.length, 0) === 1 ? "item" : "itens"}</span>}
        <Button variant="ghost" className="ml-auto min-h-11 md:min-h-9" aria-label={`Adicionar seção em ${stageName}`} onClick={() => addSection()}>
          <PlusIcon data-icon="inline-start" />Nova seção
        </Button>
      </StageGroupHeading>
      {/* Vazio = mesma caixa tracejada do bloco Assinar; preencher é opcional, então o texto é neutro ("nada a preencher"), não um "adicione". */}
      {mine.length === 0 && <p className="flex items-center justify-center rounded-md border border-dashed px-3 py-6 text-center type-meta">Nada a preencher nesta etapa.</p>}
      {mine.length > 0 && <div className="flex flex-col gap-5">
      {mine.map((s, k) => (
        <SectionEditor
          key={s.id}
          section={s}
          number={k + 1}
          sourcesBefore={sourcesBefore}
          allItems={ordered}
          setTpl={set}
          canUp={k > 0}
          canDown={k < mine.length - 1}
          onChange={(next) => setForm(form.sections.map((x) => (x.id === s.id ? next : x)))}
          onRemove={() => {
            const at = form.sections.findIndex((x) => x.id === s.id)
            setForm(form.sections.filter((x) => x.id !== s.id))
            // A section with questions was confirmed first; an empty one goes at once, with "Desfazer".
            if (s.items.length === 0) removedToast("Seção removida", s.title.trim(), () => set((cur) => ({ form: { ...cur.form, sections: insertAt(cur.form?.sections ?? [], at, s) } })))
          }}
          onMove={(d) => {
            const i = form.sections.findIndex((x) => x.id === s.id)
            const j = form.sections.findIndex((x) => x.id === mine[k + d]?.id)
            if (j < 0) return
            const next = [...form.sections]
            ;[next[i], next[j]] = [next[j], next[i]]
            setForm(next)
          }}
        />
      ))}
      </div>}
    </>
  )
}

function SectionEditor({ section, number, canUp, canDown, onChange, onRemove, onMove, sourcesBefore, allItems, setTpl }: {
  setTpl: SetTpl
  sourcesBefore: (itemId: string) => FormItem[]
  allItems: FormItem[]
  section: FormSection
  number: number
  canUp: boolean
  canDown: boolean
  onChange: (s: FormSection) => void
  onRemove: () => void
  onMove: (d: number) => void
}) {
  const { state } = useRegistry()
  const visualOffered = useVisualOffered()
  const origins = useContext(SourceContext)
  const [open, setOpen] = useState<string | null>(null)
  // Remover seção com conteúdo abre uma modal centrada (como a de remover etapa), não um popover (pedido da usuária).
  const [confirmRemove, setConfirmRemove] = useState(false)
  const setItems = (items: FormItem[]) => onChange({ ...section, items })
  const add = (kind: FormItemKind) => {
    const item = newItem(kind)
    setItems([...section.items, item])
    setOpen(item.id)
  }
  const title = section.title.trim() || "sem título"
  const n = section.items.length
  return (
    // Cada seção é uma caixa própria. A etapa não tem mais caixa externa, então não há card dentro de card.
    <section className="flex min-w-0 flex-col gap-3 rounded-lg border border-l-4 border-l-border bg-card p-6 transition-colors focus-within:border-l-primary" aria-label={`Seção ${number}: ${title}`}>
      <span className="type-label tabular-nums">Seção {number} · {n} {n === 1 ? "item" : "itens"}</span>
      {/* On a phone the title takes the whole row and its actions sit below, so the name stays readable; items-start
          keeps the actions on the title's first line when it wraps. */}
      <div className="flex flex-wrap items-start justify-end gap-1">
        <InlineName editLabel="Editar título da seção" wrap maxLength={120} value={section.title} onCommit={(t) => onChange({ ...section, title: t })} placeholder="Título da seção" aria-label="Título da seção" aria-invalid={!section.title.trim()}
          className="basis-full sm:basis-0 sm:flex-1" inputClassName="text-[1rem] leading-[1.5rem] font-semibold md:text-[1rem] py-1.75 md:py-1.75" />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="min-h-11 md:min-h-9" aria-label={`Adicionar item em ${title}`}><PlusIcon data-icon="inline-start" />Item</Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {(Object.keys(KINDS) as FormItemKind[]).map((k) => {
              const K = KINDS[k]
              return <DropdownMenuItem key={k} className="min-h-11 md:min-h-9" disabled={k === "verificacao_visual" && !visualOffered} onSelect={() => add(k)}><K.icon />{K.title}{k === "verificacao_visual" && !visualOffered && <span className="type-meta ml-auto">indisponível</span>}</DropdownMenuItem>
            })}
          </DropdownMenuContent>
        </DropdownMenu>
        <IconAction label={`Subir seção ${title}`} disabled={!canUp} onClick={() => onMove(-1)}><ArrowUpIcon /></IconAction>
        <IconAction label={`Descer seção ${title}`} disabled={!canDown} onClick={() => onMove(1)}><ArrowDownIcon /></IconAction>
        {n ? (
          <>
            <IconAction label={`Remover seção ${title}`} variant="ghost-destructive" onClick={() => setConfirmRemove(true)}><Trash2Icon /></IconAction>
            <ConfirmDialog open={confirmRemove} onOpenChange={setConfirmRemove} label="Remover" what={section.title || "seção sem título"} detail={n === 1 ? "A pergunta desta seção também será removida." : `As ${n} perguntas desta seção também serão removidas.`} onConfirm={onRemove} />
          </>
        ) : <IconAction label={`Remover seção ${title}`} variant="ghost-destructive" onClick={onRemove}><Trash2Icon /></IconAction>}
      </div>
      <SourceDisclosure id={section.id} />
      {n === 0 && <p className="type-meta">Nenhum item. Use “+ Item”.</p>}
      {n > 0 && <ul className="flex flex-col divide-y border-t">
        {section.items.map((item, i) => {
          const K = KINDS[item.kind]
          const expanded = open === item.id
          const text = (item.kind === "aviso" ? item.text : item.label).trim()
          /** Names the item in its arrow buttons, so a screen reader hears which one moves. */
          const name = text ? (text.length > 40 ? `${text.slice(0, 40)}…` : text) : `${K.title} sem ${item.kind === "aviso" ? "texto" : "rótulo"}`
          const meta = [item.kind === "texto" ? (item.long ? "longo" : "curto") : itemMeta(item, state.optionLists, state.roleTypes, { blocks: false }), item.kind === "aviso" ? "" : item.required ? "obrigatório" : "opcional"].filter(Boolean).join(" · ")
          const stops = blockCount(item, state.optionLists)
          const origin = origins?.trechos[item.id]
          const flags: { icon: typeof TextIcon; text: string }[] = [
            ...(stops ? [{ icon: OctagonXIcon, text: stops === 1 ? "Impede a etapa" : `${stops} impedem a etapa` }] : []),
            ...(item.showWhen ? [{ icon: EyeIcon, text: `Mostrar quando ${conditionText(item.showWhen, allItems, state.optionLists)}` }] : []),
            ...(origin ? [{ icon: QuoteIcon, text: `Origem · p. ${origin.pagina}` }] : []),
          ]
          const up = () => setItems(move(section.items, i, -1))
          const down = () => setItems(move(section.items, i, 1))
          /* Duplica a pergunta logo abaixo (ids novos nas opções/linhas) e já abre a cópia para editar. */
          const duplicate = () => {
            const copy = structuredClone(item)
            copy.id = uuidv7()
            if (copy.kind === "marcacao") copy.options = copy.options.map((o) => ({ ...o, id: uuidv7() }))
            if (copy.kind === "verificacao") copy.lines = copy.lines.map((l) => ({ ...l, id: uuidv7() }))
            setItems([...section.items.slice(0, i + 1), copy, ...section.items.slice(i + 1)])
            setOpen(copy.id)
          }
          /* A loose item: removed at once, "Desfazer" puts it back in place. */
          const remove = () => {
            setItems(section.items.filter((x) => x.id !== item.id))
            if (expanded) setOpen(null)
            removedToast("Item removido", name, () => setTpl((cur) => ({ form: { ...cur.form, sections: (cur.form?.sections ?? []).map((s) => (s.id === section.id ? { ...s, items: insertAt(s.items, i, item) } : s)) } })))
          }
          return (
            // py-2: respiro vertical entre itens (token do DS); com o divide-y, dá ~16px entre um item e o próximo.
            <li key={item.id} className="py-2">
              <div className="flex items-center gap-1">
                <button type="button" aria-expanded={expanded} onClick={() => setOpen(expanded ? null : item.id)}
                  className="flex min-h-12 min-w-0 flex-1 items-start gap-2 rounded-md py-2 pr-1 text-left sm:gap-3 focus-visible:outline-2 focus-visible:outline-ring">
                  <KindIcon kind={item.kind} />
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className={cn("line-clamp-2 break-words type-body font-medium", !text && TONE_TEXT.attention)}>{text || `${K.title} sem ${item.kind === "aviso" ? "texto" : "rótulo"}`}</span>
                    <span className="line-clamp-2 break-words type-meta"><span className="font-medium text-foreground/80">{K.title}</span>{meta ? ` · ${meta}` : ""}
                      {item.kind === "numero" && item.min !== undefined && item.max !== undefined && item.min > item.max && <span className={TONE_TEXT.stop}> · mínimo maior que o máximo</span>}</span>
                    {flags.length > 0 && (
                      <span className="flex min-w-0 flex-wrap gap-x-3 gap-y-0.5">
                        {flags.map((f) => <span key={f.text} className="flex min-w-0 max-w-full items-center gap-1 type-meta"><f.icon className="size-3.5 shrink-0" aria-hidden /><span className="truncate">{f.text}</span></span>)}
                      </span>
                    )}
                    {/* Afordância de abrir: "Ver mais" pequeno, azul e discreto abaixo da meta, só quando fechado.
                        Ao abrir, o "Ver menos" vai para o fim do editor (pedido da usuária), sem linha divisória. */}
                    {!expanded && <span className="mt-2 w-fit type-meta font-medium text-primary underline-offset-4 hover:underline">Ver mais</span>}
                  </span>
                </button>
                {/* On a phone the row keeps its width for the text; move, duplicate and remove sit in the open item. */}
                <div className="hidden shrink-0 items-center sm:flex">
                  <IconAction label={`Subir ${name}`} disabled={i === 0} onClick={up}><ArrowUpIcon /></IconAction>
                  <IconAction label={`Descer ${name}`} disabled={i === n - 1} onClick={down}><ArrowDownIcon /></IconAction>
                  <IconAction label={`Duplicar ${name}`} onClick={duplicate}><CopyIcon /></IconAction>
                  <IconAction label={`Remover ${name}`} variant="ghost-destructive" onClick={remove}><Trash2Icon /></IconAction>
                </div>
              </div>
              {expanded && (
                <div className="flex flex-wrap gap-1 border-t border-border/60 py-2 sm:hidden">
                  <Button variant="ghost" className="min-h-11" disabled={i === 0} aria-label={`Subir ${name}`} onClick={up}><ArrowUpIcon data-icon="inline-start" />Subir</Button>
                  <Button variant="ghost" className="min-h-11" disabled={i === n - 1} aria-label={`Descer ${name}`} onClick={down}><ArrowDownIcon data-icon="inline-start" />Descer</Button>
                  <Button variant="ghost" className="min-h-11" aria-label={`Duplicar ${name}`} onClick={duplicate}><CopyIcon data-icon="inline-start" />Duplicar</Button>
                  <Button variant="ghost-destructive" className="ml-auto min-h-11" aria-label={`Remover ${name}`} onClick={remove}><Trash2Icon data-icon="inline-start" />Remover</Button>
                </div>
              )}
              {expanded && (
                <ItemEditor
                  item={item}
                  sources={sourcesBefore(item.id)}
                  onChange={(next) => setItems(section.items.map((x) => (x.id === item.id ? next : x)))}
                  setTpl={setTpl}
                />
              )}
              {/* "Ver menos" ao fim do editor aberto, alinhado ao conteúdo (sm:ml-11), sem linha acima. */}
              {expanded && (
                <button type="button" onClick={() => setOpen(null)} className="mt-3 ml-2 w-fit type-meta font-medium text-primary underline-offset-4 hover:underline sm:ml-11">Ver menos</button>
              )}
            </li>
          )
        })}
      </ul>}
    </section>
  )
}

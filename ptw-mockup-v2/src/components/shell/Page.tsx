import { useId, useRef, useState, type CSSProperties, type ReactNode } from "react"
import { ArrowLeftIcon, EllipsisIcon, SearchIcon, XIcon, type LucideIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { useT } from "./i18n"

/*
 * The page frame (DESIGN.md · Layout). Every screen renders exactly one `Page`; nothing else sets a
 * page max-width. Rhythm (DESIGN.md): back → title 8, title → meta 4, header → tabs/toolbar 16,
 * toolbar → content 12, section → section 32, side-by-side columns 24.
 */

/** Button height rule (DESIGN.md): 44 px below md, 36 px above. */
const H = "h-11 md:h-9"

/**
 * The one frame: fluid up to a max, then centered (symmetric margins); children stack 16 apart (header → tabs/toolbar).
 * `size="narrow"` (60rem) para telas de conteúdo curto; o padrão é 90rem. `frame` troca o máximo (ex.: "80rem").
 */
export function Page({ children, className, size = "full", frame }: { children: ReactNode; className?: string; size?: "full" | "narrow"; frame?: string }) {
  // A moldura é fluida: o conteúdo acompanha a largura até um máximo (`--page-frame`) e, passando disso,
  // centraliza (margens simétricas). As faixas de largura total (`.app-page-header` e `.app-page-bleed`:
  // cabeçalho, rodapé de ação, banners) vão de ponta a ponta; o conteúdo delas volta ao mesmo frame, centrado.
  return (
    <div
      className={cn(
        "app-page flex w-full min-w-0 flex-col gap-5",
        "[&>*:not(.app-page-header):not(.app-page-bleed)]:mx-auto [&>*:not(.app-page-header):not(.app-page-bleed)]:w-full [&>*:not(.app-page-header):not(.app-page-bleed)]:max-w-[var(--page-frame)]",
        className,
      )}
      style={{ "--page-frame": frame ?? (size === "narrow" ? "60rem" : "90rem") } as CSSProperties}
    >
      {children}
    </div>
  )
}

/**
 * Narrow content inside the frame, always on the title's left edge (never centered on its own).
 * `form` = 40rem (forms, ≈65ch), `list` = 48rem (trees and simple lists).
 */
export function Narrow({ size = "form", children, className }: { size?: "form" | "list"; children: ReactNode; className?: string }) {
  return <div className={cn("flex w-full min-w-0 flex-col gap-4", size === "form" ? "max-w-[40rem]" : "max-w-[48rem]", className)}>{children}</div>
}

/* ---------- header ---------- */

export interface PageAction {
  /** Verb + object, the same wherever this action appears ("Nova versão"). */
  label: string
  onClick?: () => void
  /** Renders a link instead of a button. */
  href?: string
  icon?: LucideIcon
  disabled?: boolean
  /** Red text; never allowed as `primary`. */
  destructive?: boolean
  /**
   * Ask before running `onClick` in a popover. Menu items (destructive) show "`label` “`what`”?" + `detail`;
   * a primary/secondary button shows just `detail` + a confirm button (e.g. activating a version).
   */
  confirm?: { what?: string; detail?: string }
}

export interface PageActions {
  /** The one filled button of the header, rightmost. */
  primary?: PageAction
  /** Up to 2 outline buttons left of the primary; below md they move into the "⋯" menu. */
  secondary?: PageAction[]
  /** Everything else (Renomear, Remover…), behind "⋯". */
  menu?: PageAction[]
}

function ActionButton({ a, variant, className }: { a: PageAction; variant: "default" | "secondary" | "outline"; className?: string }) {
  const Icon = a.icon
  const [ask, setAsk] = useState(false)
  const body = <>{Icon && <Icon data-icon="inline-start" />}{a.label}</>
  // Destrutiva (ex.: Excluir rascunho): botão de contorno vermelho (só a borda), não preenchido.
  const v = a.destructive ? "destructive" : variant
  if (a.href) return <Button asChild variant={v} size="lg" className={className}><a href={a.href} aria-disabled={a.disabled || undefined}>{body}</a></Button>
  // Botão com confirmação: um popover explica antes de executar (ex.: ativar versão).
  if (a.confirm) return (
    <Popover open={ask} onOpenChange={setAsk}>
      <PopoverTrigger asChild><Button variant={v} size="lg" className={className} disabled={a.disabled}>{body}</Button></PopoverTrigger>
      <PopoverContent align="end" collisionPadding={16} className="flex w-72 max-w-[calc(100vw-2rem)] flex-col gap-2">
        {a.confirm.detail && <span className="type-body">{a.confirm.detail}</span>}
        <Button variant={a.destructive ? "destructive" : "default"} className="min-h-11 md:min-h-9" onClick={() => { setAsk(false); a.onClick?.() }}>{a.label}</Button>
      </PopoverContent>
    </Popover>
  )
  return <Button variant={v} size="lg" className={className} disabled={a.disabled} onClick={a.onClick}>{body}</Button>
}

function MoreMenu({ secondary, menu }: { secondary: PageAction[]; menu: PageAction[] }) {
  const [ask, setAsk] = useState<PageAction | null>(null)
  const asking = useRef(false)
  const { t } = useT()
  const run = (a: PageAction) => {
    if (a.href) { window.location.assign(a.href); return }
    // Open after the menu has closed: opening in the same click lets the closing menu dismiss it.
    if (a.confirm) { asking.current = true; setTimeout(() => setAsk(a), 0); return }
    a.onClick?.()
  }
  const item = (a: PageAction, cls?: string) => {
    const Icon = a.icon
    return (
      <DropdownMenuItem key={a.label} className={cn("min-h-11 md:min-h-9", cls)} disabled={a.disabled} variant={a.destructive ? "destructive" : "default"} onSelect={() => run(a)}>
        {Icon && <Icon />}{a.label}
      </DropdownMenuItem>
    )
  }
  return (
    <Popover open={!!ask} onOpenChange={(o) => { if (!o) setAsk(null) }}>
      <DropdownMenu>
        <PopoverAnchor asChild>
          <DropdownMenuTrigger asChild>
            {/* Só secundárias nele: abaixo de lg o "⋯" segura a secundária; de lg pra cima ela volta a ser botão. */}
            <Button variant="outline" size="icon" aria-label={t("page.moreActions")} className={cn("size-11", menu.length === 0 && "lg:hidden")}><EllipsisIcon /></Button>
          </DropdownMenuTrigger>
        </PopoverAnchor>
        <DropdownMenuContent align="end" className="min-w-48"
          onCloseAutoFocus={(e) => { if (asking.current) { e.preventDefault(); asking.current = false } }}>
          {secondary.map((a) => item(a, "lg:hidden"))}
          {secondary.length > 0 && menu.length > 0 && <DropdownMenuSeparator className="lg:hidden" />}
          {menu.map((a) => item(a))}
        </DropdownMenuContent>
      </DropdownMenu>
      <PopoverContent align="end" collisionPadding={16} onFocusOutside={(e) => e.preventDefault()} className="flex w-64 max-w-[calc(100vw-2rem)] flex-col gap-2">
        {ask?.confirm && (
          <>
            <span className="type-body">{ask.label} “{ask.confirm.what}”?</span>
            {ask.confirm.detail && <span className="type-meta">{ask.confirm.detail}</span>}
            <Button variant={ask.destructive ? "destructive" : "default"} className="min-h-11 md:min-h-9" onClick={() => { const a = ask; setAsk(null); a.onClick?.() }}>{ask.label}</Button>
          </>
        )}
      </PopoverContent>
    </Popover>
  )
}

export interface PageHeaderProps {
  /** Detail pages only: "← <real parent name>", never just "Voltar". */
  back?: { label: string; href?: string; onClick?: () => void }
  /** A leading icon in a tinted square, left of the title (usually the page's menu icon, `shell/nav.ts`). */
  icon?: LucideIcon
  /** The page's only h1 (22/600). Never an input. */
  title: ReactNode
  /** Aceito por compatibilidade; não é mais exibido ao lado do título. A contagem fica no toolbar da lista e na paginação. */
  count?: number
  /** One muted line; a Estado/Situação badge goes here, not on its own line. */
  meta?: ReactNode
  /** Um badge ao lado do título (mesma linha), com respiro de 24px. Use só quando o subtítulo seria
   * apenas o badge de situação (ex.: página de versão); telas com texto no subtítulo mantêm o badge no `meta`. */
  titleBadge?: ReactNode
  actions?: PageActions
  /** Monospaced title, for codes only (asset tag). */
  mono?: boolean
  /** Uma barra de abas encostada na borda inferior da faixa: o sublinhado da aba vira a própria linha
   * do cabeçalho. Passe a `TabsList` (precisa estar dentro de um `Tabs` que envolva esta `PageHeader`). */
  tabs?: ReactNode
}

/**
 * Page header (DESIGN.md · Layout): a full-width band, flush under the top bar and reaching both edges
 * of the content area ("de ponta a ponta"). The band cancels the `<main>` padding with negative margins
 * and re-pads inside to the page frame, so the icon, title and actions line up with the content below.
 * Inside: a tinted icon square (optional), the h1 + count, the actions on the right, one meta line.
 */
export function PageHeader({ back, icon: Icon, title, meta, titleBadge, actions, mono, tabs }: PageHeaderProps) {
  const primary = actions?.primary
  const secondary = (actions?.secondary ?? []).slice(0, 2)
  const menu = actions?.menu ?? []
  // A long origin name (e.g. a model title) truncates instead of widening the page.
  const backBody = <><ArrowLeftIcon data-icon="inline-start" /><span className="min-w-0 truncate">{back?.label}</span></>
  const backCls = "-ml-2 w-fit max-w-full min-h-11 px-2 text-foreground md:min-h-9 print:hidden"
  return (
    <header className={cn("app-page-header -mx-4 -mt-5 border-b border-border bg-background md:-mx-6 md:-mt-6 lg:-mx-8 print:hidden",
      // Com abas na faixa: zera o respiro interno (pb de 4px do app-page-header) para a linha da lista
      // cair sobre a borda do cabeçalho, e encurta a margem para o conteúdo encostar logo abaixo.
      tabs ? "-mb-2 pb-0!" : "mb-3 md:mb-4")}>
      {/* A faixa vai de ponta a ponta; o conteúdo interno volta à largura da moldura (`--page-frame`).
          Com abas, a faixa não tem padding embaixo: a lista encosta na borda inferior e o sublinhado da
          aba ativa cai sobre a linha do cabeçalho. */}
      <div className={cn("px-4 md:px-6 lg:px-8", tabs ? "pt-8" : "py-8")}>
        <div className="mx-auto flex w-full min-w-0 flex-col gap-2 max-w-[var(--page-frame,90rem)]">
        {back && (back.href
          ? <Button asChild variant="ghost" className={backCls}><a href={back.href}>{backBody}</a></Button>
          : <Button variant="ghost" className={backCls} onClick={back.onClick}>{backBody}</Button>)}
        {/* Celular: título (com a tag inline) em cima, ações numa linha própria embaixo. Do md pra cima,
            lado a lado com as ações à direita. */}
        {/* Only a menu (no primary): it stays on the title's line, never alone on a row of its own. */}
        <div className={cn("flex min-w-0 gap-3 md:flex-row md:items-start md:gap-6", primary ? "flex-col" : "flex-row items-start")}>
          {/* Ícone + bloco de texto (título e subtítulo): o ícone centraliza no bloco inteiro. */}
          <div className="flex min-w-0 flex-1 items-center gap-3">
            {Icon && (
              <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary max-sm:hidden">
                <Icon className="size-5" />
              </span>
            )}
            <div className="flex min-w-0 flex-col gap-1">
              <div className="flex min-h-11 min-w-0 flex-wrap items-center gap-x-4 gap-y-1 sm:gap-x-6 md:min-h-9">
                <h1 className={cn(mono ? "type-data-title" : "type-page", "min-w-0 break-words")}>{title}</h1>
                {titleBadge}
              </div>
              {meta && <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 type-body text-muted-foreground">{meta}</div>}
            </div>
          </div>
          {(primary || secondary.length > 0 || menu.length > 0) && (
            // Celular: a linha de ações vai de ponta a ponta e o botão primário estica; do md pra cima
            // ela encolhe ao conteúdo, à direita do título.
            <div className={cn("flex shrink-0 items-center gap-2", primary && "max-md:w-full")}>
              {secondary.map((a) => <ActionButton key={a.label} a={a} variant="secondary" className="max-lg:hidden" />)}
              {(secondary.length > 0 || menu.length > 0) && <MoreMenu secondary={secondary} menu={menu} />}
              {primary && <ActionButton a={primary} variant="default" className="max-md:flex-1" />}
            </div>
          )}
        </div>
        {/* Abas encostadas na base da faixa: a lista cresce 56px e o sublinhado cai sobre a borda do cabeçalho. */}
        {tabs && <div className="mt-4">{tabs}</div>}
        </div>
      </div>
    </header>
  )
}

/* ---------- sections ---------- */

/**
 * A section of the page (DESIGN.md): h2 15/600, no icon, no card; optional ghost "+ Item" on the right.
 * Consecutive PageSections inside a gap-4 column (Page, Narrow, SidePanel main) end up 32 apart.
 */
export function PageSection({ title, action, children, className }: { title: string; action?: ReactNode; children: ReactNode; className?: string }) {
  const id = useId()
  return (
    <section aria-labelledby={id} className={cn("page-section flex min-w-0 flex-col gap-3", className)}>
      <div className="flex min-h-11 items-center gap-2 md:min-h-9">
        <h2 id={id} className="type-heading">{title}</h2>
        {action && <div className="ml-auto flex items-center gap-1">{action}</div>}
      </div>
      {children}
    </section>
  )
}

/** Linha e coluna de cada item numa grade de 2 colunas (sm); um item `wide` ocupa a linha inteira.
 * Função pura (fora do render) para a divisória ficar só entre linhas, nunca no topo/fundo nem nas colunas. */
function placeProps(items: { wide?: boolean }[]): { row: number; right: boolean; solo: boolean }[] {
  const out: { row: number; right: boolean; solo: boolean }[] = []
  let col = 0
  let row = 0
  for (let i = 0; i < items.length; i++) {
    const r = items[i]
    if (r.wide && col !== 0) { row++; col = 0 }
    const next = items[i + 1]
    // Item à esquerda sem par à direita (último, ou seguido de um wide): ocupa a linha inteira,
    // para a divisória cruzar as duas colunas em vez de parar no meio.
    const solo = !r.wide && col === 0 && (!next || !!next.wide)
    out.push({ row, right: !r.wide && col === 1, solo })
    if (r.wide) { row++; col = 0 } else if (++col === 2) { col = 0; row++ }
  }
  return out
}

/** Label/value grid (DESIGN.md): 2 colunas a partir de sm, só divisórias horizontais entre linhas
 * (sem caixa externa nem verticais). Um item `wide` ocupa a linha inteira.
 * `flow`: variação que acompanha a largura do container (auto-fill): 2 colunas no painel estreito e
 * mais quando o card vai para o topo em tela cheia; sem divisórias entre campos, só abaixo do `wide`
 * (ex.: a Descrição). Usada hoje só na página de versão; padronizar nas demais telas é decisão à parte. */
export function PropertyList({ items, className, flow }: { items: { label: string; value: ReactNode; wide?: boolean }[]; className?: string; flow?: boolean }) {
  if (flow) return (
    <dl className={cn("grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-[repeat(auto-fill,minmax(8rem,1fr))]", className)}>
      {items.map((r) => (
        <div key={r.label} className={cn("flex min-w-0 flex-col gap-1", r.wide && "col-span-full border-b border-border pb-4 last:border-b-0 last:pb-0")}>
          <dt className="type-label">{r.label}</dt>
          {/* min-h + items-center para os valores com ícone (Origem, Criada em) alinharem com os de texto puro na mesma linha. */}
          <dd className="flex min-h-5 min-w-0 items-center break-words type-body">{r.value}</dd>
        </div>
      ))}
    </dl>
  )
  const place = placeProps(items)
  return (
    <dl className={cn("grid grid-cols-1 sm:grid-cols-2", className)}>
      {items.map((r, i) => (
        <div key={r.label} className={cn(
          "flex min-w-0 flex-col gap-1 py-2.5",
          (r.wide || place[i].solo) && "sm:col-span-2",
          place[i].right && "sm:ps-6",
          i > 0 && "border-t border-border",
          place[i].row === 0 && i > 0 && "sm:border-t-0",
        )}>
          <dt className="type-label">{r.label}</dt>
          <dd className="min-w-0 break-words type-body">{r.value}</dd>
        </div>
      ))}
    </dl>
  )
}

/* ---------- record layout (model C) ---------- */

/**
 * Model C body: `children` (tabs) on the left, a 20rem panel on the right from xl, sticky.
 * Below xl the whole aside (actions, then properties) stacks above the content; the caller renders
 * the facts only here, never duplicated in the content.
 */
/** A card of the side panel (facts, readiness): white, border, 24 px inside, rounded 16. One look for every panel card. */
export function PanelCard({ children, className, ...rest }: React.ComponentProps<"div">) {
  return <div data-slot="panel-card" {...rest} className={cn("flex min-w-0 flex-col gap-6 rounded-2xl border bg-card p-6 shadow-elev-2", className)}>{children}</div>
}

export function SidePanel({ label, actions, properties, children, panelWidth = "20rem", below, fitMain }: {
  /** Accessible name of the panel, e.g. "Estado e ações da PT". */
  label: string
  /** Order: state → next person → primary → secondaries (DESIGN.md). */
  actions?: ReactNode
  /** Usually a PropertyList; shown in the aside at every width. */
  properties?: ReactNode
  children: ReactNode
  /** Right column width from xl (default 20rem). Pages with a short form use a wider panel in a narrower frame. */
  panelWidth?: string
  /** Extra card(s) under the facts card, in the same right column (and stacked above content below xl). */
  below?: ReactNode
  /**
   * From xl the right column is exactly as tall as the main content and does not grow it: the facts card keeps
   * its height and `below` fills the rest (a card there takes `flex-1 min-h-0` and scrolls inside).
   */
  fitMain?: boolean
}) {
  return (
    <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_var(--sp-aside)] xl:items-start xl:gap-6" style={{ "--sp-aside": panelWidth } as CSSProperties}>
      {(actions || properties || below) && (
        <div className={cn("min-w-0 xl:col-start-2 xl:row-start-1", fitMain ? "xl:relative xl:self-stretch" : "xl:sticky xl:top-20")}>
          {/* fitMain: the column is laid out over the row (absolute), so its height follows the main content. */}
          <div className={cn("flex min-w-0 flex-col gap-6", fitMain && "xl:absolute xl:inset-0")}>
            {(actions || properties) && (
              <aside aria-label={label} className="shrink-0">
                <PanelCard>
                  {actions}
                  {/* empty:hidden: a facts block that renders nothing leaves no divider behind. */}
                  {properties && <div className={cn("empty:hidden", actions && "border-t pt-4")}>{properties}</div>}
                </PanelCard>
              </aside>
            )}
            {below && (fitMain ? <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-6">{below}</div> : below)}
          </div>
        </div>
      )}
      <div data-slot="side-panel-main" className="flex min-w-0 flex-col gap-4 xl:col-start-1 xl:row-start-1">{children}</div>
    </div>
  )
}

/* ---------- list toolbar (DESIGN.md) ---------- */

export interface ListToolbarProps {
  search: { value: string; onChange: (v: string) => void; label: string; placeholder?: string }
  /** Segmented ToggleGroup (≤ 4 options) or a Select (more). */
  filters?: ReactNode
  /** Any search text or filter active: shows "N de M" and "Limpar filtros". */
  filtering?: boolean
  onClear?: () => void
  /** Rows shown, collection total, and the noun as [singular, plural]. */
  count: { shown: number; total: number; noun: [string, string] }
  /** The table/list below; sits 24 px under the toolbar (DS rhythm 16/24), the same on every list screen. */
  children?: ReactNode
  /** Many filters (more than one group): they get their own row under search and total, instead of squeezing between them. */
  filtersBelow?: boolean
  /** Mostra a contagem "N de M" (padrão: sim). Oculta, segue anunciada ao leitor de tela (sr-only). */
  showCount?: boolean
}

/** Search (20rem) · filters · "N de M <noun>" on the right; stacked on narrow containers. */
export function ListToolbar({ search, filters, filtering, onClear, count, children, filtersBelow, showCount = true }: ListToolbarProps) {
  const { t } = useT()
  const { shown, total, noun } = count
  const word = total === 1 ? noun[0] : noun[1]
  const searchId = useId()
  // "Limpar filtros" fica sempre visível e só ativa quando há algo filtrado (volta tudo para "Todos").
  // Sempre ghost, sem borda (padrão de botão sem borda do DS): só o texto, alinhado aos controles pela base da linha.
  const clear = onClear && <Button variant="ghost" className={cn(H, "w-fit text-foreground")} disabled={!filtering} onClick={onClear}>{t("toolbar.clearFilters")}</Button>
  return (
    <div className="app-list-panel @container flex min-w-0 flex-col gap-6">
      <div className={cn("flex flex-col @3xl:flex-row @3xl:flex-wrap @3xl:items-end @3xl:gap-x-6 @3xl:gap-y-4", filtersBelow ? "gap-3" : "gap-4")}>
        <div className="flex flex-col gap-2 @3xl:w-80 @3xl:shrink-0">
          {/* Rótulo discreto, caixa normal, menor que o texto do campo (12 vs 14), igual aos filtros. */}
          <label htmlFor={searchId} className="text-xs leading-none font-medium text-muted-foreground">{t("common.search")}</label>
          <div className="relative">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input id={searchId} value={search.value} onChange={(e) => search.onChange(e.target.value)} aria-label={search.label} placeholder={search.placeholder ?? search.label} className="px-8 max-md:h-11" />
            {search.value && (
              <Button variant="ghost" size="icon" aria-label={t("toolbar.clearSearch")} className="absolute top-1/2 right-0 size-11 -translate-y-1/2 md:size-9" onClick={() => search.onChange("")}><XIcon /></Button>
            )}
          </div>
        </div>
        {/* Poucos filtros: a busca fica na sua linha e os filtros + "Limpar" + a contagem vão numa zona que reflui
            logo abaixo (reticências/quebra conforme a largura). De @3xl pra cima, `contents` devolve tudo à linha
            única original; o desktop fica idêntico. A contagem gruda no fim da zona (ml-auto). */}
        {!filtersBelow ? (
          <>
            {/* Filtros + "Limpar" numa zona que reflui; de @3xl pra cima `contents` devolve tudo à linha única. */}
            <div className="flex min-w-0 flex-wrap items-end gap-x-6 gap-y-4 @3xl:contents">
              {filters && <div className="flex min-w-0 flex-wrap items-end gap-3">{filters}</div>}
              {clear}
            </div>
            {/* Contagem: sempre à esquerda, em linha própria abaixo dos filtros (combinado), com respiro acima; de
                @3xl pra cima ocupa a linha inteira (w-full) para não grudar no fim da linha dos filtros. */}
            <p role="status" aria-live="polite" className={cn("type-meta whitespace-nowrap mt-2 @3xl:w-full @3xl:pb-1", !showCount && "sr-only")}>
              {/* A default filter (Quadro opens on "Em andamento") also hides rows: say so. */}
              {filtering || shown !== total ? `${shown} ${t("common.of")} ${total} ${word}` : `${total} ${word}`}
            </p>
          </>
        ) : (
          <p role="status" aria-live="polite" className={cn("type-meta whitespace-nowrap @3xl:ml-auto @3xl:pb-2", !showCount && "sr-only")}>
            {filtering || shown !== total ? `${shown} ${t("common.of")} ${total} ${word}` : `${total} ${word}`}
          </p>
        )}
      </div>
      {filtersBelow && filters && (
        <div className="flex min-w-0 flex-col gap-3 @3xl:flex-row @3xl:flex-wrap @3xl:items-end">
          {filters}
          {clear}
        </div>
      )}
      {children}
    </div>
  )
}

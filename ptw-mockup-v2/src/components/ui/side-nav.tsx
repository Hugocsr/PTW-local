import * as React from "react"
import { PanelLeftCloseIcon, PanelLeftOpenIcon, Settings2Icon, XIcon, type LucideIcon } from "lucide-react"
import { cn } from "cn"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"

/**
 * Menu lateral de navegação (presentacional, orientado a dados) — o mesmo componente que o app usa.
 * Topo: a faixa do produto (Permit One) com o botão de recolher; abaixo, o card da empresa (abre as
 * Configurações da empresa); depois as seções. O ícone usa o azul do DS (`--sidebar-accent-foreground`)
 * em todos os itens; o ativo se destaca pelo fundo em primária suave, negrito e uma barra de 3px.
 *
 * **Recolher:** o botão alterna entre a largura cheia (72) e um trilho só de ícones (16). Recolhido, cada
 * item vira o ícone centralizado (rótulo no `title`/`aria-label`), os rótulos de seção somem e o contador
 * vira um ponto sobre o ícone. O estado é interno por padrão; passe `collapsed` para controlá-lo.
 */
export interface SideNavItem {
  key: string
  label: string
  icon: LucideIcon
  /** Único contador do menu: trabalho esperando por mim ("Sua vez"). */
  badge?: number
}
export interface SideNavSection {
  label: string
  items: SideNavItem[]
}
export interface SideNavProduct {
  /** Nome do produto, fixo em todas as plantas (ex.: "Permit One"). Usado quando não há `logo`. */
  name: string
  /** Sigla curta para o símbolo (ex.: "P1"). Usada quando não há `logo`/`symbol`. */
  mark: string
  /** Logo completo do produto (símbolo + nome), mostrado quando o menu está expandido. Ausente: usa `mark` + `name`. */
  logo?: React.ReactNode
  /** Só o símbolo do produto, mostrado quando o menu está recolhido (vira o botão de expandir). Ausente: usa o ícone de expandir. */
  symbol?: React.ReactNode
}
export interface SideNavCompany {
  name: string
  /** Sigla curta da empresa (ex.: "A"): o símbolo quando não há imagem. */
  mark: string
  /** Símbolo quadrado da empresa (a versão ícone do logo); sem ele, a sigla. */
  iconUrl?: string
  /** Abre as Configurações da empresa; sem isso, o card é só a marca (não clicável). */
  onOpen?: () => void
  active?: boolean
}

function SideNav({
  product,
  company,
  active,
  sections,
  onSelect,
  collapsed: collapsedProp,
  defaultCollapsed = false,
  onToggle,
  drawer = false,
  className,
  ...props
}: Omit<React.ComponentProps<"nav">, "onSelect"> & {
  product: SideNavProduct
  company?: SideNavCompany
  active?: string
  sections: SideNavSection[]
  onSelect?: (key: string) => void
  /** Controla o estado recolhido. Ausente, o componente controla sozinho. */
  collapsed?: boolean
  defaultCollapsed?: boolean
  onToggle?: (collapsed: boolean) => void
  /** No drawer (celular/tablet) o menu é um overlay: o botão do topo fecha (X), não recolhe (ícone de painel). */
  drawer?: boolean
}) {
  const [internal, setInternal] = React.useState(defaultCollapsed)
  const collapsed = collapsedProp ?? internal
  const toggle = () => {
    const next = !collapsed
    if (collapsedProp === undefined) setInternal(next)
    onToggle?.(next)
  }

  const toggleClass = "flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none [&_svg]:size-[18px]"

  const companyInner = company && (
    <>
      {company.iconUrl ? (
        <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-[8px] bg-sidebar-accent" aria-hidden>
          <img src={company.iconUrl} alt="" className="size-full object-contain" />
        </span>
      ) : (
        <span className="flex size-10 shrink-0 items-center justify-center rounded-[8px] bg-sidebar-accent text-sm font-bold text-sidebar-accent-foreground" aria-hidden>{company.mark}</span>
      )}
      {!collapsed && (
        <span className="flex min-w-0 flex-col gap-1">
          {/* Rótulo-categoria decorativo; o nome acessível do botão vem do aria-label. Contraste AA (/80). */}
          <span className="text-xs font-semibold leading-none text-sidebar-foreground/80">Empresa</span>
          <strong className="truncate text-sm font-semibold leading-tight text-sidebar-foreground">{company.name}</strong>
        </span>
      )}
      {!collapsed && company.onOpen && (
        <Settings2Icon className="ml-auto size-4 shrink-0 text-sidebar-foreground/70" aria-hidden />
      )}
    </>
  )

  return (
    <TooltipProvider delayDuration={0}>
    <nav
      data-slot="side-nav"
      data-collapsed={collapsed ? "" : undefined}
      aria-label="Navegação principal"
      className={cn(
        // overflow-hidden: na expansão os rótulos entram já com a largura cheia; recortá-los ao trilho evita o
        // "pulo" do texto sobre o conteúdo enquanto a largura ainda cresce. A lista rola por conta própria.
        "flex shrink-0 flex-col overflow-hidden border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-200 ease-out",
        collapsed ? "w-16" : "w-72",
        className
      )}
      {...props}
    >
      {/* Faixa do produto: 64px, com a linha embaixo; a empresa vem 32px abaixo dela. */}
      <div className={cn("flex h-16 shrink-0 items-center gap-2 border-b border-sidebar-border", collapsed ? "justify-center px-0" : "px-4")}>
        {collapsed ? (
          // Recolhido: o símbolo do produto; no hover/foco ele vira a seta de expandir, com tooltip à direita.
          <Tooltip>
            <TooltipTrigger asChild>
              {product.symbol ? (
                <button type="button" aria-label="Expandir painel" aria-expanded={false} onClick={toggle}
                  className="group flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-[8px] transition-colors hover:bg-sidebar-accent focus-visible:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none">
                  <span className="flex items-center justify-center group-hover:hidden group-focus-visible:hidden">{product.symbol}</span>
                  <PanelLeftOpenIcon className="hidden size-[18px] text-sidebar-accent-foreground group-hover:block group-focus-visible:block" aria-hidden />
                </button>
              ) : (
                <button type="button" aria-label="Expandir painel" aria-expanded={false} onClick={toggle} className={toggleClass}>
                  <PanelLeftOpenIcon />
                </button>
              )}
            </TooltipTrigger>
            <TooltipContent side="right">Expandir painel</TooltipContent>
          </Tooltip>
        ) : (
          <>
            {product.logo ?? (
              <>
                <span className="flex size-10 shrink-0 items-center justify-center rounded-[8px] bg-primary text-sm font-bold text-primary-foreground" aria-hidden>{product.mark}</span>
                <span className="type-subtitle truncate">{product.name}</span>
              </>
            )}
            {drawer ? (
              <button type="button" aria-label="Fechar menu" aria-expanded onClick={toggle} className={cn(toggleClass, "ml-auto")}>
                <XIcon />
              </button>
            ) : (
              <Tooltip>
                <TooltipTrigger asChild>
                  <button type="button" aria-label="Recolher painel" aria-expanded onClick={toggle} className={cn(toggleClass, "ml-auto")}>
                    <PanelLeftCloseIcon />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="right">Recolher painel</TooltipContent>
              </Tooltip>
            )}
          </>
        )}
      </div>

      {/* Card da empresa: 16px de respiro acima; a linha fica só na faixa do produto.
          Mesmo respiro nos quatro lados do botão: px-3 nas laterais, py-3 em cima e embaixo (sem altura fixa, que colava o topo/base). */}
      {company && (
        <div className={cn("mt-4 flex shrink-0 items-center py-3", collapsed ? "justify-center px-2" : "px-3")}>
          {(() => {
            const control = company.onOpen ? (
              <button
                type="button"
                onClick={company.onOpen}
                aria-current={company.active ? "page" : undefined}
                aria-label={`Configurações da empresa ${company.name}`}
                className={cn(
                  "flex w-full min-w-0 cursor-pointer items-center gap-2.5 rounded-[10px] text-left transition-colors hover:bg-sidebar-accent/60 focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none",
                  // Recolhido: anel abraça o ícone com 2px (size-11 sobre 40px). Expandido: chip a 2px na esquerda (pl-0.5) e o ⚙ à direita (pr-3) alinhado com o botão de recolher acima.
                  collapsed ? "size-11 justify-center p-0 hover:bg-transparent" : "py-0.5 pl-0.5 pr-3",
                  company.active && "bg-sidebar-accent/60 ring-2 ring-primary"
                )}
              >
                {companyInner}
              </button>
            ) : (
              <div className={cn("flex w-full min-w-0 items-center gap-2.5", collapsed ? "justify-center" : "px-1.5 py-1")}>
                {companyInner}
              </div>
            )
            // Recolhido: o nome da empresa vira tooltip à direita, igual aos itens do menu.
            return collapsed ? (
              <Tooltip>
                <TooltipTrigger asChild>{control}</TooltipTrigger>
                <TooltipContent side="right">{company.name}</TooltipContent>
              </Tooltip>
            ) : control
          })()}
        </div>
      )}

      {/* Lista: respiro do topo, seções separadas por 24px, itens quase colados. */}
      <div className={cn("flex flex-1 flex-col gap-6 overflow-y-auto pb-4", collapsed ? "px-2 pt-6" : "px-3 pt-6")}>
        {sections.map((section) => (
          <div key={section.label} className="flex flex-col gap-1">
            {!collapsed && (
              <div className="px-3 pb-1 text-xs font-bold tracking-wide text-sidebar-foreground/80 uppercase">
                {section.label}
              </div>
            )}
            <ul className="flex flex-col gap-0.5">
              {section.items.map((item) => {
                const isActive = item.key === active
                const Icon = item.icon
                const btn = (
                  <button
                    type="button"
                    aria-current={isActive ? "page" : undefined}
                    aria-label={collapsed ? item.label : undefined}
                    onClick={() => onSelect?.(item.key)}
                    className={cn(
                      "flex min-h-11 w-full cursor-pointer items-center rounded-md text-left text-sm font-medium transition-colors [&_svg]:size-[18px] [&_svg]:shrink-0 [&_svg]:text-sidebar-accent-foreground",
                      collapsed ? "justify-center px-0" : "gap-3 px-3",
                      isActive
                        ? "bg-sidebar-accent font-semibold text-sidebar-accent-foreground"
                        : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                    )}
                  >
                    <span className="relative flex shrink-0 items-center justify-center">
                      <Icon />
                      {collapsed && item.badge ? (
                        <span
                          aria-hidden
                          className="absolute -top-1.5 -right-1.5 size-2 rounded-full bg-sidebar-primary ring-2 ring-sidebar"
                        />
                      ) : null}
                    </span>
                    {!collapsed && <span className="min-w-0 flex-1 truncate">{item.label}</span>}
                    {!collapsed && item.badge ? (
                      <span className="ml-auto min-w-5 rounded-full bg-sidebar-primary px-1.5 text-center text-xs font-semibold leading-5 text-sidebar-primary-foreground tabular-nums">
                        {item.badge}
                        <span className="sr-only"> para agir</span>
                      </span>
                    ) : null}
                  </button>
                )
                return (
                  <li key={item.key} className="relative">
                    {isActive && (
                      <span
                        aria-hidden
                        className="absolute top-1/2 left-0 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-sidebar-accent-foreground"
                      />
                    )}
                    {/* Recolhido: o rótulo vira um tooltip que abre à direita, fora do trilho (o `aria-label` mantém o nome acessível). */}
                    {collapsed ? (
                      <Tooltip>
                        <TooltipTrigger asChild>{btn}</TooltipTrigger>
                        <TooltipContent side="right">{item.label}</TooltipContent>
                      </Tooltip>
                    ) : (
                      btn
                    )}
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </div>
    </nav>
    </TooltipProvider>
  )
}

export { SideNav }

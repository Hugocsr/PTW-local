import { navigationSections } from "@/core/navigation"
import { NAV, NAV_GROUP_LABELS, type ViewKey } from "./nav"
import { useSim } from "@/sim/SimProvider"
import { useBrand } from "@/data/brand"
import { PRODUCT } from "@/core/brand"
import { useSidebar } from "@/components/ui/sidebar"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { SideNav, type SideNavSection } from "@/components/ui/side-nav"
import { PermitOneLogo, PermitOneSymbol } from "@/components/ui/permit-one-logo"

/**
 * O menu lateral do app É o componente do design system (`@/components/ui/side-nav`): o mesmo que o Storybook
 * documenta (Components/Navigation), alimentado aqui com os dados reais — produto (Permit One), empresa da
 * planta (abre as Configurações da empresa), seções por grant (`navigationSections`), rótulo e ícone de cada
 * item (`shell/nav`), rota ativa e o único contador "Sua vez" (Dashboard). O estado de recolher e o drawer no
 * celular continuam vindo do `SidebarProvider` (shadcn): só a navegação passa a ser o SideNav.
 * Rótulos fixos em pt-BR (o i18n fica para a trilha própria); a estrutura e os itens de menu são os do app.
 */
export function AppSidebar({ active, agir, onGo, onOpenCompany }: { active: string; agir: number; onGo: (k: ViewKey) => void; onOpenCompany?: () => void }) {
  const access = useSim()
  const brand = useBrand()
  const { isMobile, state, openMobile, setOpenMobile, toggleSidebar } = useSidebar()
  const sections: SideNavSection[] = navigationSections(access).map((s) => ({
    label: NAV_GROUP_LABELS[s.group],
    items: s.views.map((k) => ({ key: k, label: NAV[k].title, icon: NAV[k].icon, badge: k === "dashboard" && agir > 0 ? agir : undefined })),
  }))
  const product = { name: PRODUCT.name, mark: PRODUCT.mark, logo: <PermitOneLogo />, symbol: <PermitOneSymbol className="size-8" /> }
  const select = (key: string) => { onGo(key as ViewKey); if (isMobile) setOpenMobile(false) }

  // Celular: o SideNav aberto dentro do drawer; o recolher fecha o drawer e o foco volta ao botão do cabeçalho.
  if (isMobile) {
    const company = { name: brand.name, mark: brand.mark, iconUrl: brand.symbolUrl ?? undefined, active: active === "empresa", onOpen: onOpenCompany ? () => { onOpenCompany(); setOpenMobile(false) } : undefined }
    return (
      <Sheet open={openMobile} onOpenChange={setOpenMobile}>
        <SheetContent side="left" showCloseButton={false} className="w-72 max-w-[calc(100vw-2rem)] gap-0 border-0 bg-transparent p-0"
          onCloseAutoFocus={(event) => { event.preventDefault(); document.querySelector<HTMLButtonElement>('[data-slot="sidebar-trigger"]')?.focus() }}>
          <SheetHeader className="sr-only"><SheetTitle>Menu</SheetTitle><SheetDescription>Navegação principal do aplicativo.</SheetDescription></SheetHeader>
          <SideNav product={product} company={company} active={active} sections={sections} onSelect={select} collapsed={false} drawer onToggle={() => setOpenMobile(false)} className="h-full w-full border-r-0" />
        </SheetContent>
      </Sheet>
    )
  }
  // Computador: o SideNav é a coluna fixa à esquerda; o recolher (ícone no topo do menu) usa o estado do provider.
  const company = { name: brand.name, mark: brand.mark, iconUrl: brand.symbolUrl ?? undefined, active: active === "empresa", onOpen: onOpenCompany }
  return (
    <SideNav product={product} company={company} active={active} sections={sections} collapsed={state === "collapsed"} onToggle={() => toggleSidebar()} onSelect={select} className="sticky top-0 h-svh self-start" />
  )
}

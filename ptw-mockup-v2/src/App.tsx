import { lazy, Suspense, useEffect, useRef, useState, useSyncExternalStore } from "react"
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb"
import { PermitOneSymbol } from "@/components/ui/permit-one-logo"
import { PRODUCT } from "@/core/brand"
import { LANGUAGE_SWITCH } from "@/core/i18n"
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { AppSidebar } from "@/components/shell/AppSidebar"
import { ResourceFooter } from "@/components/shell/ResourceFooter"
import { NAV, type ViewKey } from "@/components/shell/nav"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { Toaster } from "@/components/ui/sonner"
import { RegistryProvider, useRegistry } from "@/registry/store"
import { PermitProvider, usePermits } from "@/permit/store"
import { SimProvider, useSim } from "@/sim/SimProvider"
import { Page, PageHeader } from "@/components/shell/Page"
import { DataProvider, useCell, useData, useDataMode } from "@/data/context"
import { AuditProvider } from "@/audit/store"
import { QuadroView } from "@/components/work/QuadroView"
import { DashboardView } from "@/components/work/Dashboard/DashboardView"
import { dashboardTab, legacyDashboardHash } from "@/core/dashboard"
import { useMyWork } from "@/components/work/useMyWork"
import { mustActCount } from "@/core/myWork"
import { PermitWizardView, NovaPtModelGate } from "@/components/work/PermitWizard"
import { SimControl } from "@/components/work/SimControl"
import { CommandPalette } from "@/components/shell/CommandPalette"
import { LanguageToggle } from "@/components/shell/LanguageToggle"
import { LanguageProvider, useT } from "@/components/shell/i18n"
import { permitName } from "@/core/permitFormat"
import { LoginView } from "@/components/shell/LoginView"
import { WallView } from "@/components/work/WallView"
import { canReadView } from "@/core/navigation"
import { IntegrationsPage } from "@/features/visual-analysis"
import { toast } from "sonner"

/* Cadastro and Configuração load on first visit; the work screens ship in the main bundle. */
const LocationDetailView = lazy(() => import("@/components/registry/HierarchyView").then((m) => ({ default: m.LocationDetailView })))
const AssetDetailView = lazy(() => import("@/components/registry/AssetsView").then((m) => ({ default: m.AssetDetailView })))
const AssetManagementView = lazy(() => import("@/components/registry/AssetManagement").then((m) => ({ default: m.AssetManagementView })))
const PersonDetailView = lazy(() => import("@/components/registry/PeopleView").then((m) => ({ default: m.PersonDetailView })))
const UsersView = lazy(() => import("@/components/registry/Users/UsersView").then((m) => ({ default: m.UsersView })))
const TemplatesView = lazy(() => import("@/components/registry/TemplatesView").then((m) => ({ default: m.TemplatesView })))
const AuditView = lazy(() => import("@/components/audit/AuditView").then((m) => ({ default: m.AuditView })))
const CatalogsView = lazy(() => import("@/components/registry/Catalogs/CatalogsView").then((m) => ({ default: m.CatalogsView })))
const AppearanceView = lazy(() => import("@/components/registry/AppearanceView").then((m) => ({ default: m.AppearanceView })))
const EmpresaView = lazy(() => import("@/components/registry/EmpresaView").then((m) => ({ default: m.EmpresaView })))
const GroupsView = lazy(() => import("@/components/registry/GroupsView").then((m) => ({ default: m.GroupsView })))
const ProfilesView = lazy(() => import("@/components/registry/ProfilesView").then((m) => ({ default: m.ProfilesView })))
const DelegationsView = lazy(() => import("@/components/registry/DelegationsView").then((m) => ({ default: m.DelegationsView })))

/** Screen per route; titles, groups and icons live in the menu table (`shell/nav.ts`). */
const VIEWS = {
  dashboard: DashboardView, solicitacoes: QuadroView, ativos: AssetManagementView,
  pessoas: UsersView, modelos: TemplatesView, catalogos: CatalogsView, auditoria: AuditView, identidade: AppearanceView, grupos: GroupsView, perfis: ProfilesView, delegacoes: DelegationsView, integracoes: IntegrationsPage,
} satisfies Record<ViewKey, unknown>

/**
 * `#solicitacoes`, … `#pt/<permitId>/<tab>`, `#ativos/<id>` (Gestão de Ativos with a plant, area or equipment
 * open), `#pessoas/<id>`; `#ativo/<id>` and `#local/<id>` are the full page of one asset or place
 * (relations, people, history), opened from Gestão de Ativos.
 */
/** `wizard`: the PT as one wizard (SPEC 039): `#nova-pt`, `#pt/<id>/<aba>`; the review addresses `#nova-pt-v2`, `#pt-v2/<id>` are aliases. */
type Route = { view: ViewKey | "empresa"; permitId?: string; tab?: string; recordId?: string; newPermit?: boolean; page?: "ativo" | "local"; wizard?: boolean; /** Nova PT escolhendo o modelo sobre a lista (#nova-pt). */ choosingModel?: boolean; /** Modelo já escolhido na modal (#nova-pt/novo/<modelo>). */ startTemplate?: string }
/** Old names: Locais is part of Gestão de Ativos (SGI). Minha área, Pendências, Campo and Desabilitados are the Dashboard (SPEC 001, legacyDashboardHash). */
const ALIAS: Record<string, string> = { locais: "ativos", usuarios: "pessoas" }
const fromHash = (): Route => {
  const [head, id, tab] = window.location.hash.slice(1).split("/")
  // SPEC 014: the form names the draft it created (`#nova-pt/<id>`); opening that address (reload, link) goes to the draft.
  // SPEC 039: the wizard is the PT. `#nova-pt-v2` and `#pt-v2/<id>` (its review addresses) still open it.
  // A Nova PT abre escolhendo o modelo sobre a lista (#nova-pt); "/novo" é o wizard, com o modelo em "/novo/<id>".
  if (head === "nova-pt" || head === "nova-pt-v2") {
    if (id === "novo") return { view: "solicitacoes", newPermit: true, wizard: true, startTemplate: tab }
    if (id) return { view: "solicitacoes", permitId: id, wizard: true, tab: "etapas" }
    return { view: "solicitacoes", newPermit: true, choosingModel: true }
  }
  if ((head === "pt" || head === "pt-v2") && id) return { view: "solicitacoes", permitId: id, wizard: true, tab: tab ?? "etapas" }
  // SPEC 014: "#solicitacoes/rascunhos" opens the list on the person's drafts.
  if (head === "solicitacoes") return id === "rascunhos" ? { view: "solicitacoes", tab: "rascunhos" } : { view: "solicitacoes" }
  const legacy = legacyDashboardHash(head, id)
  if (legacy) { const [, t] = legacy.split("/"); return { view: "dashboard", tab: t } }
  if (head === "dashboard") return { view: "dashboard", tab: dashboardTab(id) }
  // "#auditoria/pt/<id>": Auditoria filtered by one PT (from its Histórico).
  if (head === "auditoria") return id === "pt" && tab ? { view: "auditoria", tab: `pt/${tab}` } : { view: "auditoria" }
  // One asset or one place on its own page; an id that matches nothing shows "não encontrado" there.
  if ((head === "ativo" || head === "local") && id) return { view: "ativos", recordId: id, page: head }
  if ((head === "ativos" || head === "locais") && id) return { view: "ativos", recordId: id }
  if ((head === "pessoas" || head === "usuarios") && id) return { view: "pessoas", recordId: id }
  // Modelos: "#modelos/<id>" abre o modelo; "#modelos/<id>/<versão>" abre a versão, para o breadcrumb aprofundar.
  if (head === "modelos" && id) return { view: "modelos", recordId: id, tab }
  // SPEC 005: Catálogos replaces Tipos and Listas; the old routes open the matching catalog.
  if (head === "tipos") return { view: "catalogos", tab: "tipos-local" }
  if (head === "listas") return { view: "catalogos", tab: id ? `lista/${id}` : undefined }
  if (head === "catalogos") return { view: "catalogos", tab: id ? (id === "lista" ? (tab ? `lista/${tab}` : undefined) : id) : undefined }
  // SPEC 002: "#grupos/<id>" and "#perfis/<id>" open one group or profile beside the list.
  if ((head === "grupos" || head === "perfis") && id) return { view: head, tab: id }
  // A empresa (Configurações da empresa) não é item de menu: abre pelo bloco da empresa no topo da sidebar.
  // A Identidade visual mora nela, então #identidade é um apelido de #empresa.
  if (head === "empresa" || head === "identidade") return { view: "empresa" }
  const key = ALIAS[head] ?? head
  return { view: key in VIEWS ? (key as ViewKey) : "dashboard" }
}
/** The one spelling of a route; unknown, aliased or over-long hashes are rewritten to it. */
const canonical = (r: Route) => r.choosingModel ? "nova-pt" : r.wizard ? (r.permitId ? `pt/${r.permitId}/${r.tab ?? "etapas"}` : `nova-pt/novo${r.startTemplate ? `/${r.startTemplate}` : ""}`) : r.page && r.recordId ? `${r.page}/${r.recordId}` : r.recordId ? `${r.view}/${r.recordId}${r.view === "modelos" && r.tab ? `/${r.tab}` : ""}` : r.permitId ? `pt/${r.permitId}/${r.tab ?? "etapas"}` : r.view === "dashboard" && r.tab ? `dashboard/${r.tab}` : (r.view === "auditoria" || r.view === "grupos" || r.view === "perfis" || r.view === "catalogos" || r.view === "solicitacoes") && r.tab ? `${r.view}/${r.tab}` : r.view
const normalize = (): Route => {
  const r = fromHash()
  const want = `#${canonical(r)}`
  if (window.location.hash !== want) window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}${want}`)
  return r
}

const go = (k: ViewKey | "empresa") => { window.location.hash = k }

/**
 * Um crumb do breadcrumb: trunca com reticências dentro da própria caixa (nunca vaza, nunca sobrepõe) e,
 * só quando o texto está de fato cortado, mostra o nome inteiro num tooltip. `onClick` presente = link
 * (sobe um nível); ausente = a página atual. A altura da linha vem do `BreadcrumbItem` (DS).
 */
function Crumb({ label, onClick, truncable = false }: { label: string; onClick?: () => void; truncable?: boolean }) {
  const [el, setEl] = useState<HTMLElement | null>(null)
  const [truncated, setTruncated] = useState(false)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (!el) return
    const check = () => setTruncated(el.scrollWidth > el.clientWidth + 1)
    check()
    const ro = new ResizeObserver(check)
    ro.observe(el)
    return () => ro.disconnect()
  }, [el, label])
  // Truncamento posicional: as migalhas curtas (a raiz e "Versão N") nunca cortam (shrink-0); só o nome
  // dinâmico (modelo/PT/registro) encolhe e trunca, e no tablet ganha um teto para as reticências aparecerem
  // um pouco antes. Assim a raiz fica sempre inteira e quem cede o espaço é sempre o nome comprido.
  const sizing = truncable
    ? "min-w-0 max-w-full truncate md:max-w-[14rem] lg:max-w-[24rem]"
    : "shrink-0 whitespace-nowrap"
  const node = onClick
    ? <BreadcrumbLink asChild><button ref={setEl} type="button" className={`block min-h-11 md:min-h-9 ${sizing}`} onClick={onClick}>{label}</button></BreadcrumbLink>
    : <BreadcrumbPage ref={setEl} className={`block ${sizing}`}>{label}</BreadcrumbPage>
  // Tooltip sempre montado (evita remonte do crumb) e controlado: só abre quando o texto está cortado.
  return (
    <Tooltip open={truncated && open} onOpenChange={setOpen} delayDuration={300}>
      <TooltipTrigger asChild>{node}</TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

function Shell() {
  const [route, setRoute] = useState<Route>(normalize)
  const demo = useDataMode() === "memoria"
  const { state } = useRegistry()
  const { permits } = usePermits()
  const work = useMyWork()
  const access = useSim()
  const { t } = useT()
  const { session: sessionPort } = useData()
  // Selo "Demonstração": dados em memória ou instalação que deixa trocar de pessoa sem senha (SPEC 022, decisão 3; mantido na SPEC 033).
  const passwordless = useCell(sessionPort).devLogin
  // SPEC 002: groups grant permissions that change between calls; the menu follows on navigation,
  // on focus, on the event stream's notice of groups/people (SPEC 034) and every 60 s as a fallback
  // (the API already decides by the current ones on every call).
  useEffect(() => {
    const refresh = () => void sessionPort.refreshGrants?.()
    const timer = window.setInterval(refresh, 60_000)
    window.addEventListener("focus", refresh)
    window.addEventListener("hashchange", refresh)
    return () => { window.clearInterval(timer); window.removeEventListener("focus", refresh); window.removeEventListener("hashchange", refresh) }
  }, [sessionPort])
  const routeAllowed = route.view === "empresa" ? access.canEditModels : canReadView(route.view, access)
  const previousRead = useRef<{ view: ViewKey | "empresa"; allowed: boolean } | null>(null)
  useEffect(() => {
    const previous = previousRead.current
    previousRead.current = { view: route.view, allowed: routeAllowed }
    if (previous?.view === route.view && previous.allowed && !routeAllowed) {
      go("dashboard")
      toast.error("Seu acesso a esta tela foi alterado. Você voltou para o Dashboard.")
    }
  }, [route.view, routeAllowed])
  useEffect(() => {
    const on = () => setRoute(normalize())
    window.addEventListener("hashchange", on)
    return () => window.removeEventListener("hashchange", on)
  }, [])
  const current = route.view === "empresa" ? { title: "Configurações da empresa" } : NAV[route.view]
  // Rótulo-raiz da trilha pelo i18n (chave `nav.<view>`); sem chave (ex.: empresa, solicitações) cai no título fixo.
  const rootKey = `nav.${route.view}`
  const rootTranslated = t(rootKey)
  const rootLabel = rootTranslated === rootKey ? current.title : rootTranslated
  const View = route.view === "empresa" ? EmpresaView : VIEWS[route.view]
  const permit = route.permitId ? permits.find((p) => p.id === route.permitId) : undefined
  // The open record on Ativos/Locais detail, like the PT number (code · name).
  const record = route.recordId && route.view === "ativos" ? state.assets.find((r) => r.id === route.recordId) ?? state.locations.find((r) => r.id === route.recordId) : undefined
  const person = route.recordId && route.view === "pessoas" ? state.people.find((p) => p.id === route.recordId) : undefined
  const recordLabel = person ? person.name : record ? `${record.code} · ${record.name}` : undefined
  // Modelos aprofunda o breadcrumb: Modelos de PT › <modelo> › Versão N. O modelo e a versão vêm do id na rota.
  const template = route.recordId && route.view === "modelos" ? state.templates.find((t) => t.id === route.recordId) : undefined
  const templateVersion = template && route.tab ? template.versions.find((v) => v.id === route.tab) : undefined

  return (
    <SidebarProvider className="app-shell">
      <AppSidebar active={route.view} agir={mustActCount(work)} onGo={go} onOpenCompany={() => go("empresa")} />
      <SidebarInset className="min-w-0 bg-surface-canvas print:bg-white">
        <a href="#workspace-content" onClick={(e) => { e.preventDefault(); document.getElementById("workspace-content")?.focus() }} className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-4 focus:z-50 focus:rounded-lg focus:bg-background focus:p-3 focus:shadow-elev-3">Ir para o conteúdo</a>
        <header className="sticky top-0 z-20 flex min-h-16 shrink-0 print:hidden items-center gap-2 border-b bg-background px-4 lg:gap-4 lg:px-6">
          {/* Só mobile/tablet: abre o drawer. No desktop o recolher mora dentro do SideNav. */}
          <SidebarTrigger aria-label="Abrir menu" className="size-11 lg:hidden" />
          {/* No drawer (abaixo de lg) a marca some do topo; trazemos so o simbolo, discreto, ao lado do menu. Leva ao Dashboard. */}
          <button type="button" onClick={() => go("dashboard")} aria-label={`${PRODUCT.name}, ir para o Dashboard`}
            className="flex shrink-0 items-center rounded-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none lg:hidden">
            <PermitOneSymbol className="size-7" />
          </button>
          {/* Divisor entre a marca e o breadcrumb: só no tablet (onde os dois aparecem), para a trilha não parecer o nome do logo. */}
          <div className="mx-2.5 hidden h-6 w-px shrink-0 bg-border md:block lg:hidden" aria-hidden="true" />
          {/* No celular a trilha viraria toquinhos sem sentido e repetiria a seta de voltar + o título da página;
              escondemos abaixo de md e deixamos um espaçador no lugar. De md pra cima ela cabe e trunca com tooltip. */}
          <Breadcrumb className="hidden min-w-0 md:block md:flex-1">
            <BreadcrumbList className="min-w-0 flex-nowrap overflow-x-clip">
              {/* Primeiro item = a própria página (sem a seção do menu, que não é destino): vira link ao entrar num detalhe.
                  Cada <Crumb> trunca dentro da própria caixa (nunca vaza) e, só quando corta, mostra o nome inteiro num tooltip.
                  overflow-x-clip contém só na horizontal: a vertical fica visível para o anel de foco do teclado não ser cortado. */}
              <BreadcrumbItem className="shrink-0">
                <Crumb label={rootLabel} onClick={route.permitId || route.recordId ? () => go(route.view) : undefined} />
              </BreadcrumbItem>
              {route.permitId && (<><BreadcrumbSeparator /><BreadcrumbItem className="min-w-0"><Crumb truncable label={permit ? permitName(permit) : "PT"} /></BreadcrumbItem></>)}
              {route.recordId && route.view !== "modelos" && (<><BreadcrumbSeparator /><BreadcrumbItem className="min-w-0"><Crumb truncable label={recordLabel ?? "Não encontrado"} /></BreadcrumbItem></>)}
              {route.view === "modelos" && template && (<>
                <BreadcrumbSeparator />
                <BreadcrumbItem className="min-w-0"><Crumb truncable label={template.name} onClick={templateVersion ? () => { window.location.hash = `modelos/${template.id}` } : undefined} /></BreadcrumbItem>
                {templateVersion && (<><BreadcrumbSeparator /><BreadcrumbItem className="shrink-0"><Crumb label={t("templates.versionN", { n: templateVersion.number })} /></BreadcrumbItem></>)}
              </>)}
            </BreadcrumbList>
          </Breadcrumb>
          {/* Sem a trilha no celular, este espaçador empurra busca/idioma/pessoa para a direita. */}
          <div className="flex-1 md:hidden" aria-hidden="true" />
          {/* Instalação que deixa entrar sem senha: o selo evita confundir com o ambiente real (SPEC 022, decisão 3). */}
          {(demo || passwordless) && <span className="shrink-0 rounded bg-secondary px-2 py-1 text-xs font-medium text-secondary-foreground">Demonstração</span>}
          <CommandPalette />
          {LANGUAGE_SWITCH && <LanguageToggle />}
          <SimControl />
        </header>
        {/* Padding only: each screen owns its frame through <Page> (72rem, shell/Page.tsx). */}
        {/* flex-1: o conteúdo ocupa toda a altura abaixo do cabeçalho, para a ActionBar do wizard encostar no rodapé mesmo com pouco conteúdo. */}
        <main id="workspace-content" tabIndex={-1} className="flex w-full min-w-0 flex-1 flex-col gap-4 px-4 pt-5 pb-8 outline-none md:px-6 md:pt-6 lg:px-8">
          <Suspense fallback={<p className="type-meta" role="status">Carregando…</p>}>
            {!routeAllowed ? <Page><PageHeader title="Acesso não disponível" /><p className="type-body">Sua conta não tem acesso a esta tela.</p><a href="#dashboard" className="type-body underline underline-offset-2">Voltar para o Dashboard</a></Page> : route.wizard ? <PermitWizardView key={route.permitId ?? route.startTemplate ?? "new"} id={route.permitId} tab={route.tab} startTemplate={route.startTemplate} /> : route.recordId ? (route.page === "ativo" ? <AssetDetailView id={route.recordId} /> : route.page === "local" ? <LocationDetailView id={route.recordId} /> : route.view === "pessoas" ? <PersonDetailView id={route.recordId} /> : route.view === "modelos" ? <TemplatesView recordId={route.recordId} versionId={route.tab} /> : <AssetManagementView recordId={route.recordId} />) : route.view === "dashboard" ? <DashboardView tab={route.tab} /> : route.view === "solicitacoes" ? <>{/* Nova PT: a modal de modelo abre sobre a lista (#nova-pt). */}<QuadroView segment={route.tab} />{route.choosingModel && <NovaPtModelGate />}</> : route.view === "auditoria" ? <AuditView key={route.tab ?? ""} permitFilter={route.tab?.slice(3)} /> : route.view === "grupos" ? <GroupsView tab={route.tab} /> : route.view === "perfis" ? <ProfilesView tab={route.tab} /> : route.view === "catalogos" ? <CatalogsView tab={route.tab} /> : <View />}
          </Suspense>
        </main>
        {!demo && <ResourceFooter />}
      </SidebarInset>
      {/* Toast sempre no canto inferior direito (lugar mais comum), no celular e no computador: um só lugar para o "Desfazer". */}
      {/* Above the fixed action bar (it holds the button the message is about). */}
      <Toaster position="bottom-right" offset={{ bottom: 96 }} mobileOffset={{ bottom: 152 }} />
    </SidebarProvider>
  )
}

/** A session is opened only after its reference data and work have arrived. */
function Gate() {
  const { session } = useData()
  const status = useSyncExternalStore(session.subscribe, () => session.get().status)
  const wall = useSyncExternalStore((f) => { window.addEventListener("hashchange", f); return () => window.removeEventListener("hashchange", f) }, () => window.location.hash === "#parede")
  return status !== "aberta" ? <LoginView /> : wall ? <WallView /> : <Shell />
}

export function App() {
  return (
    <LanguageProvider>
      <TooltipProvider>
        <DataProvider>
          <SimProvider>
            <AuditProvider>
              <RegistryProvider>
                <PermitProvider><Gate /></PermitProvider>
              </RegistryProvider>
            </AuditProvider>
          </SimProvider>
        </DataProvider>
      </TooltipProvider>
    </LanguageProvider>
  )
}

export default App

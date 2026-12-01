/** Canonical destinations; navigation never grants permission to write or sign. */
/** "dashboard" joins Minha área and Desabilitados agora (SPEC 001); old routes are aliases in App. */
/** "catalogos" (SPEC 005) joins Tipos and Listas; `#tipos` and `#listas` are aliases in App. */
/** "grupos" and "perfis" (SPEC 002) form the SGI "Acesso" section: groups grant access profiles to their members. */
/** "pessoas" is "Usuários" in Acesso (SPEC 007, SGI): the key stays, `#usuarios` is an alias in App. */
/** "ativos" is Gestão de Ativos (SGI): plants, areas and equipment on one screen; the old "locais" route opens it. */
export const NAVIGATION_VIEWS = ["dashboard", "solicitacoes", "ativos", "grupos", "pessoas", "perfis", "modelos", "catalogos", "identidade", "delegacoes", "integracoes", "auditoria"] as const
export type NavigationView = typeof NAVIGATION_VIEWS[number]
export interface NavigationAccess { canEditRegistry: boolean; canEditModels: boolean; canAudit: boolean; canExport: boolean }
export const NAVIGATION_GROUPS = ["operation", "registry", "configuration", "access", "governance", "reference"] as const
export type NavigationGroup = typeof NAVIGATION_GROUPS[number]
export interface NavigationSection { group: NavigationGroup; views: NavigationView[] }

/** Reference reads remain available to signed-in people; restricted views keep their own grant. */
export function canReadView(view: NavigationView, access: NavigationAccess): boolean {
  switch (view) {
    case "dashboard": case "solicitacoes":
    case "ativos": case "pessoas": case "perfis": case "modelos": case "catalogos": return true
    case "auditoria": return access.canAudit
    // Identidade visual deixa de ser item de menu: abre pela empresa no topo da sidebar (#empresa).
    case "identidade": return false
    case "grupos": return access.canEditRegistry
    case "delegacoes": return true
    case "integracoes": return access.canEditRegistry
    default: return false
  }
}

/** A destination appears once, as management or consultation, according to its existing domain grant. */
export function navigationGroup(view: NavigationView, access: NavigationAccess): NavigationGroup | null {
  if (!canReadView(view, access)) return null
  switch (view) {
    case "dashboard": case "solicitacoes": return "operation"
    // Ativos, Modelos, Catálogos e Integrações ficam juntos em Configuração.
    case "ativos": return access.canEditRegistry ? "configuration" : "reference"
    case "pessoas": case "perfis": return access.canEditRegistry ? "access" : "reference"
    case "modelos": return access.canEditModels ? "configuration" : "reference"
    case "catalogos": return access.canEditRegistry ? "configuration" : "reference"
    case "auditoria": return "governance"
    case "identidade": return "configuration"
    case "grupos": return "access"
    case "delegacoes": return "governance"
    case "integracoes": return "configuration"
    default: return null
  }
}

/** Sidebar, search and direct routes share the same read policy. */
export function visibleViews(access: NavigationAccess): NavigationView[] {
  return NAVIGATION_VIEWS.filter((view) => canReadView(view, access))
}

/** Ordered, nonempty sections for the current session, independent of the active destination. */
export function navigationSections(access: NavigationAccess): NavigationSection[] {
  const views = visibleViews(access)
  return NAVIGATION_GROUPS.map((group) => ({ group, views: views.filter((view) => navigationGroup(view, access) === group) })).filter((section) => section.views.length > 0)
}

# Cobertura do Design System — o que já está no Storybook e o que falta

Mapa versionado de **todo** componente real do app e se ele está documentado no Design System
(uma story no Storybook). Gerado da varredura de 01/12 sobre a branch `revisao-ux-ui`.

Princípio (pedido da Juliane): **não desfazer nenhum componente do Hugo**. Trazemos para o DS só
o que ainda não está lá. O DS é a fonte única: as stories importam os componentes **reais**
(`@/components/*`) e os tokens reais (`src/index.css`), sem cópia — mexeu no componente, app e
Storybook mudam juntos.

## Como ler

- `[x]` tem story · `[ ]` falta · `N/A` não vira card (infra, contexto ou tela inteira).
- **Card** = primitivo/peça reutilizável (vira uma story própria).
- **Padrão** = composição de domínio (documentada como padrão de uso, não como peça solta).
- **Tela** = página inteira (documentada via `Page`/padrões, nunca como card de componente).

---

## 1. Primitivos `ui/` (shadcn + próprios) — 35/41

Cobertos pelas stories de Componentes: alert, avatar, badge, breadcrumb, button, card, checkbox,
chip, collapsible, command, dialog, dropdown-menu, empty, field, input, input-group, item, label,
permit-one-logo, popover, radio-group, scroll-area, search-field, segmented, select, separator,
sheet, side-nav, switch, table, tabs, textarea, toggle, toggle-group, tooltip.

Trazidos agora (Lote A):
- [x] `ui/progress.tsx` — barra de progresso
- [x] `ui/skeleton.tsx` — placeholder de carregamento
- [x] `ui/required.tsx` — `RequiredMark` + `RequiredLegend` (asterisco vermelho)

Faltam (infra ou dentro de outra peça):
- [ ] `ui/calendar.tsx` — `Calendar` — N/A direto (aparece dentro de `DateInput`; documentar junto)
- [ ] `ui/sidebar.tsx` — primitivo shadcn que a `AppSidebar` embrulha — N/A (infra)
- [ ] `ui/sonner.tsx` — `Toaster` — N/A (infra; mostrar no padrão de Feedback)

## 2. Peças reutilizáveis fora de `ui/` (ALTA prioridade — viram card)

**Entradas próprias**
- [ ] `registry/NumberInput.tsx` — `NumberInput` (unidade, casas, faixa)
- [ ] `registry/SearchSelect.tsx` — `SearchSelect`
- [ ] `registry/PickList.tsx` — `PickList`
- [ ] `registry/DeferredText.tsx` — `DeferredText` (salva na pausa)
- [ ] `registry/DataTable.tsx` — `DataTable` + `PagedTable` (wrapper real do cadastro)
- [ ] `registry/DateInput.tsx` — `DateInput` — **[x] já tem story**
- [ ] `registry/TimeInput.tsx` — `TimeInput` — **[x] já tem story**

**Marca e ícones**
- [ ] `shell/BrandMark.tsx` — `BrandMark` + `BrandLogo` (símbolo/logotipo da planta)
- [ ] `shell/TypeIcon.tsx` — `AssetIcon` + `LocationIcon` (ícone por tipo)
- [x] `shell/Flag.tsx` — `Flag` (bandeiras BR/US do seletor de idioma) — nasceu do ajuste do seletor
- [ ] `ui/permit-one-logo.tsx` — `PermitOneLogo`/`PermitOneSymbol` — **[x] já tem story**

**Estado e sinais**
- [ ] `shell/StateTag.tsx` — `StateTag` ("Trabalho não liberado", "Ciclo concluído")
- [ ] `work/state.tsx` — `PermitStateBadge`, `PermitStateIcon`, `EstadoAutorizacao`, `PermitTitle`
- [ ] `work/StageCard.tsx` — `StageCard` (cartão de etapa; mesmo da PT e do Testar)
- [ ] `work/StageRail.tsx` — `StageRail` (trilho de progresso)

**Chrome e rodapé**
- [ ] `shell/LanguageToggle.tsx` — `LanguageToggle` (seletor de idioma) — novo
- [ ] `shell/ResourceFooter.tsx` — `ResourceFooter` (recursos dos contêineres)

**Campos e blocos auxiliares**
- [ ] `registry/forms.tsx` — `TextField`, `SelectField`, `FormDialog`
- [ ] `registry/common.tsx` — `Section`, `KV`, `IconTile`
- [ ] `registry/JsonView.tsx` — `JsonView`
- [ ] `registry/origem.tsx` — `SuggestedBadge`, `Excerpt`, `SourceDisclosure` (origem por item)
- [ ] `features/visual-analysis/EvalRow.tsx` — `VerdictBadge` (SPEC 020)
- [ ] `features/visual-analysis/PhotoCard.tsx` — `PhotoCard`

## 3. Composições de domínio (viram PADRÃO, não card)

- [ ] Árvore de ativos: `AssetManagement/Tree` (`AssetTree`), `Detail`, `NodeDialog`
- [ ] Dashboard: `Dashboard/MyAreaPanel`, `ProtectionsPanel`, `PermitCards`, `Notices`, `shared` (Tile/Panel)
- [ ] Formulário: `FormFill`, `FormEditor`, `FlowEditor`, `FlowReadOnly`, `work/FormSection`, `work/PermitFormTab`
- [ ] Modelo: `TemplatesView/ModelDetail`, `ModelSettings`, `TryPanel`
- [ ] Catálogos: `Catalogs/TypeCatalogPanel`, `ListCatalogPanel`, `shared`
- [ ] Grupos/Usuários/Delegações: `Groups/*`, `Users/*`, `NewDelegationDialog`, `Groups/PersonAccess`
- [ ] Importação: `ImportView/*`
- [ ] Impressão: `work/PermitSheet`, `work/SheetItem` (folha de papel)
- [ ] NR-10: `work/ElectricalPanel`
- [ ] Visão: `visual-analysis/VisualItemField`, `VisualItemEditor`, `VisualSheetBlock`, `PhotoCard`, `SkipDialog`
- [ ] Diálogos de ato: `work/AssinarDialog`, `ResumeDialog`, `StopSheet`, `ExtendDialog`, `PermitActDialog`

## 4. Telas completas (N/A como card; documentar via `Page`/padrões)

DashboardView, QuadroView, WallView, PermitDetailView, NewPermitView, PeopleView, GroupsView,
ProfilesView, DelegationsView, Users/UsersView, CatalogsView, AssetManagementView, AuditView,
LoginView, EmpresaView, AppearanceView, HierarchyView, IntegrationsView/IntegrationsPage, CargosView.

---

## Como o DS cresce (orientado a fluxo, não em lote)

Decisão da Juliane (01/12): **o DS cresce a partir do trabalho real nos fluxos**, não por varredura
especulativa. Quando um fluxo que estamos mexendo precisa de uma peça, a gente extrai/documenta ela no
DS **naquele momento** (política "extrair e usar do DS": cria o componente + story e religa a tela ao
import, mantendo aparência e comportamento). Isto evita stories soltas que envelhecem antes de alguém
olhar — o "DS lixo" que queremos evitar.

Este mapa é a **lista de pendências** (o que existe e o que falta), não um roteiro a cumprir de cima
para baixo: os fluxos é que vão puxando itens daqui. Já feito fora de fluxo: Lote A (progress, skeleton,
required) e `Flag` (nasceu do seletor de idioma).

Toda peça que entra: story importando o componente real, addon-a11y sem violação, `npm run check`
verde e `build-storybook` sem erro. Nenhum componente do Hugo é desfeito para isso.

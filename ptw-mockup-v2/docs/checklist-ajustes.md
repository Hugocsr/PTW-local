# Checklist de ajustes - revisão UX/UI

Registro durável de **tudo** que precisa entrar na branch `revisao-ux-ui`, com o estado
**real de hoje** (varredura de 01/12). Base: Hugo `a417ae4` (SPECs 017 a 021). Nosso
trabalho: 11 commits por cima (`9f8f7de` … `b2615a3`), tudo **local**, nada subido.

## Como ler

- **Branch de trabalho:** `revisao-ux-ui` (`main`/`ptw-sgi` do Hugo não são tocadas).
- **Status:** ✅ **feito na branch** · ⏳ **falta** · 🆕 **nunca feito (plano)** · ⛔ **deferido**.
- **Portão:** cada lote passou `npm run check` verde (tsc + eslint + 506 testes) e conferência
  visual no app (modo demo). Nada sobe até você dizer "ok, pode subir"; o merge é o Hugo.

> Varredura: o lote grande (`51cf931`) trouxe as telas da sua versão inteiras (DataTable,
> inputs próprios, AppearanceView, FlowReadOnly, TryPanel, ModelDetail, ModelSettings,
> shell/Page, CommandPalette, LoginView, EmpresaView…). Por isso muitos itens antes ⏳ já
> estão ✅. O que falta de verdade está na seção **Falta / deferido** no fim.

---

## 1. Fundamentos de DS (tokens em `index.css`) - ✅ FEITO

Fonte Noto Sans, azul da marca `#1559cc` e derivados, `--primary-soft-foreground`, modo
escuro azul, cores de estado AA (`--st-attention-fg` `#b45309`), escala de raios, tipografia
(`type-subtitle` 18px, `type-th` 11px tinta forte, `type-data`/`-data-title` em sans),
`workspace.css` (cartão 32px). Scroll fino nos dois eixos **sem** `scrollbar-gutter: stable`.

## 2. Moldura e shell (`Page`, sidebar, login) - ✅ FEITO

- ✅ `Page` fluido com máximo por `--page-frame` (`size` full 90rem / narrow 60rem, prop `frame`);
  faixas de largura total de ponta a ponta, conteúdo centrado.
- ✅ `PageHeader` faixa de largura total sob a top bar; prop `icon` (quadrado azul suave).
- ✅ `AppSidebar` reescrita sobre o DS `SideNav` (recolher/drawer preservados); mobile em `Sheet`;
  "Sua vez" vira badge do Dashboard; `SheetHeader` sr-only + foco devolvido ao trigger.
- ✅ Logo Permit One no topo (completo expandido / símbolo recolhido) + bloco da empresa.
- ✅ `CommandPalette`, `LoginView`, `ListToolbar` na versão da revisão.

## 3. Primitivos `ui/` - ✅ FEITO

19 primitivos trazidos da revisão (button, input, input-group, select, sheet, field, avatar,
badge, breadcrumb, checkbox, switch, toggle, tabs, dialog, popover, command, dropdown-menu,
sonner, sidebar) + os 7 novos (chip, segmented, side-nav, search-field, progress, radio-group,
permit-one-logo) e os 4 assets da marca. Alturas, `cursor-pointer`, estados e a11y inclusos.

## A. Lista de Modelos / tabela compartilhada (`DataTable` + `ListToolbar`) - ✅ FEITO

`DataTable` da revisão (filtros com "Todos", paginação sempre visível, linha inteira abre,
chevron no hover da linha e focável, `EmptyState` padrão, rótulos 12px, cabeçalho consistente).

## B. Tela da versão do modelo - ✅ FEITO

`ModelDetail` (faixa de resumo + abas em painel, `narrow`, URL por versão), `FlowReadOnly`
(stepper vertical), `TryPanel` (progresso por etapa, "Resumo (JSON)"), `ModelSettings` reestilizado.

## C. Identidade visual (`AppearanceView`) + empresa - ✅ FEITO

- ✅ Editor funciona no **demo** (porta de aparência em memória; "Aplicar" repinta tudo).
- ✅ `embedded` dentro de `#empresa` (bloco da empresa no topo da sidebar → `EmpresaView`).
- ✅ Paleta de templates acessíveis, upload de ícone (data URL no demo), barra de ação no rodapé.

## H. Logo Permit One na sidebar - ✅ FEITO (ligado na `AppSidebar`).

## Ajustes finos de tela - ✅ FEITO

- ✅ Ícone no header de **todas** as telas de menu (Dashboard, Solicitações, Ativos, Modelos,
  Catálogos, Usuários, Grupos, Perfis, Delegações, Auditoria, Integrações).
- ✅ Avatares compartilhados, `TimeInput` com picker, `DateInput`, `JsonView`, `ModelSettings`.
- ✅ Sem travessão "—" em copy (confirmado em UsersView, DelegationsView, NodeDialog, AssetManagement;
  os "—" restantes são sentinelas de "sem valor" e comentários de código).
- ✅ `@utility no-scrollbar` definido (antes no-op em command/sidebar).

## Menu lateral (era 🔒; APROVADO por você e APLICADO) - ✅ FEITO

- ✅ Identidade visual **dentro da empresa** (sai do menu; abre pelo bloco da empresa, `#empresa`).
- ✅ Ativos, Modelos, Catálogos e Integrações juntos em **Configuração**.
- ✅ Ordem dos grupos: Operação, **Configuração, Acesso**, Governança.
- ✅ Rótulo "Gestão de Ativos" → "Ativos". Ícone de Integrações → Puzzle.
- ✅ `navigation.test.ts` do Hugo atualizado para a nova estrutura; rotas e lógica dele preservadas.

---

## Falta / deferido

### Storybook (lote próprio, não toca o app) - ⏳

- ⏳ `[doc]` Trazer as stories do backup (ListToolbar, Field, Tabs vertical, EmptyState, Table,
  fundamentos de Cor/Superfície/Tipografia, Page) e `.storybook/*` + deps.
- 🆕 `[doc]` Catalogar as lacunas de `docs/ds-cobertura.md`; páginas de fundamentos que faltam
  (Espaçamento, Raio, Scroll, Acessibilidade); `Introduction.mdx` linkando a DESIGN.md.
- 🆕 `[a11y]` G1. Instalar e ligar `@storybook/addon-a11y` (axe em cada story).
- 🆕 `[limpeza]` P3. Remover `storybook-static/` velho do repositório.

### Internacionalização (⛔ deferido - trilha própria)

O **sistema** de i18n já está na branch (DICT, `translate`, `useT` com fallback pt-BR), por isso
as telas da revisão rodam em pt-BR sem tocar o App. Falta, como trilha própria:

- ⛔ `[comportamento]` F1. Seletor de idioma na top bar + `F1b` bandeiras (BR/US).
- ⛔ `[copy]` F2. PT → PTW só no inglês. `F3` datas por locale.

### Publicação (só após "ok, pode subir")

- Chromatic: `chromatic` como dev-dependency + workflow; publica quando você subir a branch e
  conectar a conta. Até lá, Storybook local (`:6006`) ou `build-storybook`.

---

## Antes de subir (quando você autorizar)

Esmagar (squash) os 11 commits num só limpo, para o Hugo não ver o vai-e-volta. Push só de
`revisao-ux-ui` (origin já está `no_push` até sua ordem). O merge é o Hugo quem faz.

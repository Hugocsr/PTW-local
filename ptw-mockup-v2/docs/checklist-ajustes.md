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

### B.1 Refino da página de versão (sessão 02/12) - ✅ FEITO

- ✅ Subtítulo "Desde {data} · Somente leitura" (não repete a situação já no badge do header).
- ✅ Seção "Situação" removida do card (o estado já aparece no badge do cabeçalho).
- ✅ Rascunho tratado: prontidão no subtítulo (N pendências / "Pronta para ativar"), "Ativar versão"
  no topo do cabeçalho com confirmação, banner de pendências com "Corrigir em {aba}", Descrição fora
  do painel (editada na aba Escopo, sem duplicar).
- ✅ Versão ativa: "Nova versão a partir desta" como ação primária do cabeçalho.
- ✅ Faixa de abas de ponta a ponta, cinza leve (`bg-muted/30`), abas alinhadas ao conteúdo, sem a
  linha cinza duplicada; hover do texto em azul primário; distâncias verticais equilibradas (`h-14`).
- ✅ Propriedades visíveis em todas as larguras (fim do bug "sumiu" abaixo de `xl`).
- ✅ Variante `flow` do `PropertyList` (só nesta página): colunas lado a lado quando o card vai pro
  topo; divisória de ponta a ponta só abaixo do item largo (Descrição).
- ✅ Card de metadados com 32px em todos os lados; conteúdo encostado no padding (ritmo por `gap-y`),
  com um pouco mais de respiro vertical quando as propriedades quebram em duas linhas (`gap-y-5`).
- ✅ Badge de situação (Ativa/Rascunho) ao lado do título, com respiro (`PageHeader.titleBadge`, 24px);
  subtítulo "Desde … · Somente leitura" e a prontidão saem (a data já está no card; pendências no aviso).
  Só nesta página, porque aqui o subtítulo seria só o badge; telas com texto no subtítulo seguem no `meta`.
- ✅ "Remover rascunho" como ação **secundária** no desktop (botão de contorno vermelho, só a borda) e no
  "⋯" abaixo de `lg`. A borda do `variant="destructive"` passou de red-200 (rosa) para `border-destructive`
  (red-600), via token, no botão do DS. "Parar" continua vermelho preenchido (`stop`).
- ✅ Origem/Criada em/Ativada em com ícone (lápis/calendário) de mesmo tamanho e espaçamento (`gap-2`);
  campo "Descrição da versão" com gap rótulo→campo de 8px (padrão do DS).

## D. Ajustes transversais (sessão 02/12) - ✅ FEITO

- ✅ Tooltip no bloco da empresa da sidebar quando recolhida (nome à direita, igual aos itens do menu).
- ✅ `AppearanceView`: "Azul PADRÃO" não quebra mais (nome trunca, a pílula fica inteira).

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

## Fluxo — acabamento do editor (sessão 03/12) - ✅ FEITO

Lote `92c72ac` (13 arquivos), `npm run check` verde (tsc + eslint + **536 testes**) e conferência no app (modo demo).

- ✅ Toast sempre no canto inferior direito, com ação "Desfazer" azul (alvo 44px no celular). `App.tsx`, `ui/sonner.tsx`.
- ✅ Campo Número em passo com stepper horizontal (menos à esquerda, mais à direita, valor ao centro; menos desabilita no piso), via `InputGroup` do DS. `NumberInput.tsx`.
- ✅ Estados vazios em caixa tracejada: ASSINAR ("Adicione ao menos uma assinatura") e PREENCHER ("Nada a preencher nesta etapa", tom neutro). `FlowEditor.tsx`, `FormEditor/StageSections.tsx`.
- ✅ Regra "diferente de" (separação) reusa o `PickList` do DS (mesmo combobox do Cargo), cabeçalho em uma linha, sem inventar desabilitação (par fixo do produto preservado). `FlowEditor.tsx`.
- ✅ Campo "Pessoa" usa o `SearchSelect` (mesmo combobox e largura do Cargo, `md:max-w-sm`). `FlowEditor.tsx`.
- ✅ "Não pode assinar" mostra o motivo real da elegibilidade, não "hoje". i18n `fe.cannotSign`.
- ✅ Dica no campo "O que a pessoa assina" (i18n `fe.whatSignsHint`); ajuda de Tipos de trabalho reduzida à referência do catálogo (`ms.workTypesHelp`).
- ✅ `InfoTip` no toggle "Obrigatória (fixa)" desabilitado, explicando o porquê (etapa obrigatória no fluxo). `ToggleField` (common.tsx) ganhou prop `hint`; i18n `fe.requiredFixedWhy`.
- ✅ `InlineName`: a caixa de edição (borda/fundo no hover e foco) abraça a área do lápis; input interno transparente/sem borda. `FormEditor/shared.tsx`.
- ✅ Espaçamentos verticais (cargo→Assinaturas, Assinaturas→separação), rótulo "Opções" (`ItemEditor.tsx`), alinhamento da linha Origem (`shell/Page.tsx`) e pendências em 12px (`ModelDetail.tsx`).

---

## Falta / deferido

### Storybook (lote próprio, não toca o app)

Pós-reconciliação, a base do Hugo já trouxe boa parte. Estado real (02/12):

- ✅ `.storybook/*` + 27 stories de componentes + fundamentos Cor/Tipografia/Elevação-e-movimento.
- ✅ `[a11y]` `@storybook/addon-a11y` **já ligado** (axe em cada story).
- ✅ `Introduction.mdx` **já existe**.
- ✅ `[limpeza]` `storybook-static/` já ignorado (`.gitignore`), nada versionado.
- ✅ **Páginas de fundamentos criadas nesta sessão (02/12):** Espaçamento, Raio (completo, 7 raios),
  Scroll, Acessibilidade. A seção de raios duplicada saiu de "Elevation & motion". `build-storybook` OK.
- ⏳ `[doc]` Catalogar os componentes que faltam em `docs/ds-cobertura.md` — **por fluxo**, não em lote
  (decisão da Juliane 01/12). Candidato natural já identificado: `Stepper` (common.tsx), usado em 3 fluxos.

### Internacionalização (⛔ deferido - trilha própria)

O **sistema** de i18n já está na branch (DICT, `translate`, `useT` com fallback pt-BR), por isso
as telas da revisão rodam em pt-BR sem tocar o App. Falta, como trilha própria:

- ⛔ `[comportamento]` F1. Seletor de idioma na top bar + `F1b` bandeiras (BR/US).
- ⛔ `[copy]` F2. PT → PTW só no inglês. `F3` datas por locale.

### Publicação (só após "ok, pode subir")

- Chromatic: `chromatic` como dev-dependency + workflow; publica quando você subir a branch e
  conectar a conta. Até lá, Storybook local (`:6006`) ou `build-storybook`.

---

## Fila de ajustes visuais (recebidos da Juliane — a fazer)

Itens que ela foi mandando (por print/anotação) para ajustar na próxima rodada. `[ ]` a fazer · `[x]` feito.

- [ ] **Página de versão — badge de situação centralizado verticalmente com o título.** Conferir que o
  selo "Ativa"/"Rascunho" fica no centro vertical do "Versão 1". O código já usa `items-center` na linha
  (`Page.tsx` ~198); verificar no visual e corrigir se o line-height do título grande (`type-page`) desalinhar.
- [ ] **Página de versão — ordem das propriedades do card.** Reordenar para **Origem, Formulário, Criada em,
  Ativada em, Etapas, Assinaturas**. Objetivo: "Criada em" e "Ativada em" lado a lado e em ordem (criada antes
  de ativada). Vale também na versão em que o card vai para o topo com tudo lado a lado (manter a mesma ordem de
  leitura). Mexe na ordem do array `properties` em `ModelDetail.tsx` + conferir o `auto-fill` da variante `flow`.

## Estado do envio (atualizado 03/12)

Já subido: a `revisao-ux-ui` foi **reconciliada** sobre a `ptw-sgi` atual do Hugo e vem recebendo os lotes de
revisão por cima; o último é `92c72ac` (acabamento do editor, aba Fluxo), empurrado com o protocolo de trava
(`no_push` restaurado após o push). `npm run check` verde (536 testes) e check da API ok. PR aberto:
`Hugocsr/PTW-local#1` ("UX/UI e Design System sobre ptw-sgi"), com a seção 03/12 adicionada ao corpo. O merge é
fast-forward e é o Hugo quem faz; `main`/`ptw-sgi` não são tocadas.

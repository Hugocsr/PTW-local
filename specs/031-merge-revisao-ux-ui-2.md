# SPEC 031: Merge da segunda revisão de UI/UX (`PTW-local-revisao-ux-ui (2)`)

| | |
|---|---|
| Status | **Executada (02/12/2026)** |
| Autor | Claude (Cowork), a pedido de Hugo Silva |
| Data | 02/12/2026 |
| Origem | `PTW-UI-UX\PTW-local-revisao-ux-ui (2).zip` (cópia do projeto já com a SPEC 030, revisada em 02/12) |
| Banco | Sem mudança |

## 1. O que veio na revisão

A revisão partiu do código atual (inclui as SPECs 027 a 030). Por isso, as diferenças são só as melhorias visuais, sem conflito com funcionalidades. Foram 13 arquivos do app, mais 3 linhas do DESIGN.md.

| Área | Mudança |
|---|---|
| Tipografia (`index.css`) | `type-label` passa a 12/600 em tinta, caixa normal (antes 11/600 caixa alta, cinza). `type-th` passa de 11 para 12 px. Fundo do tom `pending` mais forte (`#dbeafe`). |
| Página de versão do modelo (`ModelDetail`) | <ul><li>Badge de situação ao lado do título (`PageHeader.titleBadge`).</li><li>"Ativar versão" no topo do cabeçalho, com confirmação em popover.</li><li>"Remover rascunho" vira botão secundário de contorno vermelho.</li><li>Abas renomeadas e reordenadas: Escopo, Fluxo, **Importar/exportar**, **Pré-visualização**.</li><li>Faixa de abas de ponta a ponta.</li><li>Painel de metadados à direita (24rem), visível em todas as larguras.</li><li>"Nota" passa a se chamar "Descrição".</li><li>Origem e datas com ícone.</li></ul> |
| `Page.tsx` | <ul><li>`PageHeader.titleBadge`.</li><li>Ações com confirmação em popover também para botão primário e secundário.</li><li>Ação destrutiva usa `variant="destructive"`.</li><li>`PropertyList`: só divisórias horizontais, item `wide` e a variação `flow`.</li><li>`SidePanel`: largura configurável e propriedades em todas as larguras, sem a cópia `xl:hidden` no conteúdo.</li><li>Contagem das listas sempre em linha própria.</li><li>`Page frame`.</li></ul> |
| Cores e botões | O rascunho de versão passa de âmbar para azul (`pending`). O âmbar fica para o modelo sem versão ativa. Borda do botão destrutivo em `border-destructive`. `StatusBadge` um pouco maior. |
| Abas (`tabs.tsx`) | Altura 56 px e hover em azul. |
| Menu lateral | Tooltip com o nome da empresa quando o menu está recolhido. |
| Identidade visual | O nome da cor trunca e a pílula "PADRÃO" não quebra. |
| Importação | A seção "Pacote" duplicada abaixo de xl saiu, porque o painel já a mostra. |

## 2. O que não foi levado, e por quê

- **`IntegrationsView.tsx`:** é um arquivo solto, que nenhuma tela importa, e o app atual tem a tela de Integrações real (verificação visual). Levá-lo seria código morto.
- **Logotipos (`assets/brand/*.png|svg`):** só diferem por metadados (C2PA) acrescentados numa cópia anterior. A imagem é a mesma. Ficam os originais.
- **`.claude/skills` e `deploy/releases`:** a revisão tem cópias mais antigas. Ficam as atuais.

## 3. Resultados

- **Arquivos levados:**
  - `src/index.css`, `components/shell/Page.tsx`, `components/shell/Status.tsx`;
  - `components/ui/button.tsx`, `side-nav.tsx`, `tabs.tsx`;
  - `components/registry/AppearanceView.tsx`, `ImportView/ImportView.tsx`, `TemplatesView/ModelDetail.tsx`, `TemplatesView/shared.tsx`;
  - `core/i18n/registry-templates-detail.ts`, `docs/checklist-ajustes.md`, `stories/foundations/Typography.stories.tsx`.

  O DESIGN.md recebeu as 3 linhas de tom e de tipografia.
- **Verificação:**
  - `tsc` e `eslint` limpos;
  - 55 arquivos e 536 testes passando;
  - build ok;
  - sync-shared com 43 arquivos iguais.
- **Visual, no modo demo, em 1440 e 390:** versão em rascunho (badge azul, Remover rascunho e Ativar versão no topo), versão ativa (Nova versão a partir desta, painel com Descrição) e página da PT sem mudança de comportamento.

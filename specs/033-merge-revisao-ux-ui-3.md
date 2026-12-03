# SPEC 033: Merge da terceira revisão de UI/UX (branch `revisao-ux-ui`)

| | |
|---|---|
| Status | **Executada (03/12/2026)** |
| Autor | Claude (Cowork), a pedido de Hugo Silva |
| Data | 03/12/2026 |
| Origem | `github.com/Hugocsr/PTW-local`, branch `revisao-ux-ui` (22 commits sobre a `ptw-sgi` em `5a6ac5d`) |
| Banco e API | Sem mudança |

## 1. Base

A branch parte do topo atual da `ptw-sgi`, o commit `5a6ac5d` "título PermitOne". Por isso todas as funcionalidades da última versão já estão nela: SPECs 025 a 031, etapas livres, Status da PT, QR, Editar dados, PermitOne. A revisão só muda o app (`ptw-mockup-v2`), o DESIGN.md e o esquema da skill. Antes do merge, conferi tipos, lint e os 536 testes também na branch.

## 2. O que entrou (visual)

- **Página de versão:**
  - card "Pronta para ativar", ou "Para ativar, falta:" com a lista;
  - painel de dados reorganizado;
  - aviso de documento de origem na versão importada;
  - abas com rolagem interna, o que resolve a SPEC 032.
- **Escopo:**
  - tipos em combobox, com os escolhidos em pílulas e obrigatórios com `*`;
  - "Prende o equipamento" passa a se chamar "Reservar equipamento para esta PT", com a mesma regra;
  - textos de ajuda mais curtos.
- **Fluxo (editor):**
  - trilho com "N etapas", chips iguais e "+" em círculo;
  - cabeçalho da etapa com número, título 20 px (`type-stage`) e lápis;
  - seção em caixa, "PREENCHER/ASSINAR", "+ Nova seção" e "+ Nova assinatura";
  - "Ver mais" e duplicar nos itens, lixeira vermelha (`ghost-destructive`);
  - remover etapa em modal, separação de pessoas com combobox, validações em âmbar e ⓘ da etapa livre explicando a fase.
- **Componentes:**
  - combobox único (`ui/combobox.tsx`);
  - número com aumentar/diminuir, busca com "limpar";
  - borda de hover dos campos (`--border-hover`), interruptor maior, segmentado refinado;
  - `type-heading` em 16 px;
  - "Desfazer" do aviso em azul;
  - tooltip "Expandir/Recolher painel" no menu.
- **Infra de estilo:** `cn` do DS (`src/lib/cn.ts`, alias `cn` no Vite e no TS) faz os tokens `type-*` vencerem as classes tipográficas base.
- **Demo e Storybook:** cenários novos no demo (`demo/celulose/cenarios.ts`) e páginas de Espaçamento, Raio, Rolagem e Acessibilidade.

## 3. Decisões tomadas no merge

| Ponto da revisão | Decisão | Por quê |
|---|---|---|
| Selo "Demonstração" removido do topo | **Mantido** (volta em `App.tsx`) | É uma regra de segurança da SPEC 022 (decisão 3): instalação que deixa trocar de pessoa sem senha não pode parecer o ambiente real. |
| Aviso (toast) sempre embaixo à direita, também no celular | **Aceito**, com ajuste | No celular, com a barra fixa de Parar da PT na tela, o aviso sobe acima dela (`index.css`, `body:has([data-stop-bar])`). Medido em 390 px: a base do aviso fica a 88 px do rodapé, acima da barra. |
| Rolagem interna nas abas da versão | **Aceito** | É decisão de design da revisão e resolve a SPEC 032. |
| `IntegrationsView.tsx` | **Não levado** | Arquivo solto, sem uso: o app tem a tela de Integrações real. |
| `docs/checklist-ajustes.md` | **Removido**, como na revisão | A própria revisão o tirou do Git. |

## 4. Resultados

- **Verificação:** `tsc` e `eslint` limpos (inclusive as stories), 55 arquivos e 536 testes, build ok e sync-shared com 43 arquivos iguais.
- **Visual:** comparação no modo demo, `ptw-sgi` × revisão, em 1440 e 390 px: Escopo, Fluxo, versão, PT e Dashboard. A página da PT e o Dashboard não mudam de comportamento.
- **Guia do projeto:** atualizado com os textos novos (Reservar equipamento, Nova seção e Nova assinatura, Pronta para ativar).
- **SPEC 032:** fechada como resolvida pela revisão.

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

## 5. Atualização da revisão (03/12/2026, commit `d719e77`)

A branch `revisao-ux-ui` recebeu mais um commit depois do merge. Ele foi aplicado em cima da `ptw-sgi` sem conflito, e as decisões da seção 3 seguem valendo (selo "Demonstração" e aviso acima da barra de Parar).

- **Menu da conta:**
  - o botão mostra o nome com o cargo embaixo, a partir de lg;
  - o menu abre com um cabeçalho de identidade (avatar, nome, cargo e "Agora na sessão" com a hora) e "Sair" como linha de menu;
  - **trocar de pessoa** vira um menu no próprio nome, com o cargo de cada pessoa;
  - no demo, a troca volta a funcionar em memória.
- **Segurança da troca:** a lista só aparece quando a sessão permite trocar sem senha (`devLogin`). No servidor continua passando por `POST /session/dev-login`, e o atalho em memória só existe na porta do demo.
- **Barras de rolagem:** saem do estilo global (`*`). A página usa a barra do navegador, e as áreas com rolagem interna usam `.scroll-thin` ou `.scroll-auto-hide`.
- **Fluxo:**
  - acabamento do editor de etapas, seções e itens (`FlowEditor`, `FormEditor/*`);
  - marcação de erros (textos novos em `registry-flow`);
  - ajustes em `ModelDetail`, `ModelSettings`, `PickList` e `NumberInput`.
- **Solicitações de PT:** o cabeçalho ganha a linha "Abra, acompanhe e filtre as permissões de trabalho da planta."
- **Breadcrumb:** os links mostram a mãozinha (`cursor-pointer`).

**Esquema da skill:** o repositório tinha o `.claude/skills/ptw-modelo-de-formulario/ptw-modelo.schema.json` antigo, porque ele não foi junto no commit da SPEC 033 (daqui não dá para gravar em `.claude`). Por isso o teste "the schema file in the skill folder is the one in code" falhava. A versão certa vem da própria branch, pelo comando da publicação.

**Verificação:**
- `tsc` e `eslint` limpos;
- 536 testes passando, com o esquema atualizado;
- build ok;
- no modo demo, em 1440 e 390 px, o menu da conta abre e a troca de pessoa funciona (de Ricardo para Aline, 17 pessoas na lista).

## 6. Correção: rótulos sobrepostos em "Ajustes avançados" da verificação visual (03/12/2026)

**Problema:** no editor do item "Verificação visual" (Modelos › Fluxo), em "Ajustes avançados: o que fazer com cada verificação", os botões "Só informar · Exigir conferência · Impedir se confirmado" passavam por cima uns dos outros. O texto saía do botão: medido, "Impedir se confirmado" tinha 143 px de texto num botão de 134 px.

**Causa:** os botões tinham largura igual (`flex-1`, base 0) dentro de um grupo que encolhe até o conteúdo (`sm:w-fit`), com texto sem quebra. O grupo dividia a largura por três sem respeitar o rótulo mais longo.

**Correção** (`features/visual-analysis/VisualItemEditor.tsx`, também no seletor "Tipo de análise"):
- **De `sm` para cima:** cada botão fica do tamanho do seu texto (`flex-auto`, sem quebra), o que dá 95, 138 e 169 px, sem sobra nem corte.
- **Abaixo de `sm`:** colunas iguais, com o texto quebrando dentro do botão (`whitespace-normal`, `h-auto`) e todos os botões da linha com a mesma altura (`self-stretch`). O alvo de toque continua com no mínimo 44 px.

**Verificação:** medido num cenário de teste com o mesmo componente, em 640 e 330 px de largura: nenhum botão com texto maior que a largura. O `tsc` e o `eslint` passam limpos, e os 536 testes também.

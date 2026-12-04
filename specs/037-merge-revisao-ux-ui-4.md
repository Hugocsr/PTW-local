# SPEC 037: Merge da quarta revisão de UI/UX (branch `revisao-ux-ui`) com ponto de restauração

| | |
|---|---|
| Status | **Executada (04/12/2026)**: merge conferido; publicação com ponto de restauração |
| Autor | Claude (Cowork), a pedido de Hugo Silva |
| Data | 04/12/2026 |
| Origem | `origin/revisao-ux-ui` em `19b6dc8` (sobre a `ptw-sgi` em `bd18d2f`) |
| Banco e API | Sem mudança no banco nem no contrato. O núcleo compartilhado muda (`form/validate.ts`, `templateChecks.ts`), com a cópia da API igual |

## 1. Situação

A revisão já trazia a `ptw-sgi` mais recente (merge `c2e7278`, que inclui as SPECs 034 e 035). Por cima, vieram dois commits:

- **`b517f6a`, Fluxo:** dicas (tooltips) nas ações do cabeçalho da etapa (mover, remover).
- **`19b6dc8`, Modelos de PT:**
  - **Etapas:** Escopo e Fluxo viram uma aba só, **Etapas** (Etapas, Importar/exportar, Pré-visualização). O Escopo é a etapa 1 fixa, e as etapas do fluxo seguem a partir da 2.
  - **Descrição da versão:** passa para o painel da versão, editável no lugar.
  - **"Para ativar, falta":** as pendências aparecem agrupadas por etapa e recolhíveis; "Ativar versão" abre a etapa da primeira pendência.
  - **Componentes do design system:** `StageChip`, `DisclosureButton`, `ReadinessCard`, `PanelCard` e `InlineName` com lápis.

A revisão foi marcada pelo autor como **não totalmente testada**. Por isso a publicação leva um **ponto de restauração** (§4).

## 2. O que muda de funcionalidade

| Ponto | Antes | Depois | Conferência |
|---|---|---|---|
| Problemas do formulário (`core/form/validate.ts`) | Lista de textos | `validateFormIssues` devolve cada problema com a etapa onde se corrige; `validateForm` continua devolvendo os mesmos textos | Os mesmos textos, sem repetição (leitura do código e `formRules.test.ts`) |
| Assinatura sem cargo (`core/templateChecks.ts`) | "etapas 1. Solicitação…" | Numeração a partir de 2, porque a etapa 1 é o Escopo na tela | Só muda o texto mostrado no editor de modelos |
| Abas da versão | Escopo, Fluxo, Importar/exportar, Pré-visualização | Etapas (1. Escopo, 2…), Importar/exportar, Pré-visualização | Conferido na demonstração (1440 e 390 px) |

Banco, OpenAPI, regras de ativação (`activationDenied`, PTW15) e a PT em si não mudam.

## 3. Verificação (04/12/2026)

- **App:** `tsc -b` e `eslint` limpos; **543 testes** passando (56 arquivos).
- **API:** `tsc` e `eslint` limpos; `sync-shared --check` com 43 arquivos iguais; **276 testes com o banco real**.
- **Merge simulado:** o merge com as mudanças locais ainda não enviadas (SPECs 034 a 036, guia) entra sem conflito.
- **Demonstração (1440 e 390 px):** a página da versão abre com Etapas, Importar/exportar e Pré-visualização. "Nova versão a partir desta" cria o rascunho e mostra "Pronta para ativar". Sem erros de página.
- **Observado e já existente antes (não é desta revisão):** na demonstração, o endereço direto de uma versão (`#modelos/<id>/<versão>`) não abre a versão numa página recém-carregada, porque os ids das versões de demonstração mudam a cada carga. Com a API, os ids são fixos.

## 4. Ponto de restauração

Antes do merge, a `ptw-sgi` atual ganha uma **tag anotada** e uma **branch de backup**, enviadas ao GitHub:

- tag `restauro/2026-12-04-antes-ux-4`;
- branch `backup/ptw-sgi-2026-12-04`.

As duas apontam para o último commit sem a revisão, incluindo as SPECs 034 a 036 e o guia. Para voltar:

- **Já publicado (recomendado):** `git revert -m 1 <commit do merge>`, depois push. Desfaz o merge sem reescrever o histórico, e a Vercel publica a volta.
- **Antes de publicar, ou se combinarem reescrever:** `git reset --hard restauro/2026-12-04-antes-ux-4` e `git push --force-with-lease origin ptw-sgi`.

Nenhum script de banco entra nesta publicação, então voltar não exige nada no Supabase.

## 5. Ajuste junto com o merge

- **Remover `components/registry/IntegrationsView.tsx`:** a revisão trouxe de volta essa tela "em breve" que não está ligada a nada. Ela já tinha sido removida nas SPECs 022 e 033, e a rota de Integrações usa `features/visual-analysis`.
- **Atualizar o guia do projeto:** aba Etapas, Escopo como etapa 1 e pendências por etapa.

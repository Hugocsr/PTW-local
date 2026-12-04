# SPEC 038: Assinatura desenhada nas etapas da PT

| | |
|---|---|
| Status | **Executada (04/12/2026)** |
| Autor | Claude (Cowork), a pedido de Hugo Silva |
| Data | 04/12/2026 |
| Base | `ptw-sgi` com as SPECs 030 a 037 |
| Banco e API | Sim: tabela nova (assinatura cadastrada), duas colunas em `ptw.signature` (obrigatórias em assinatura nova), um campo novo no corpo de `signPermit` e `submitPermit`, rotas de "minha assinatura" e da imagem |

## 1. Problema e objetivo

Hoje, assinar uma etapa é **segurar o botão** "Segure para assinar" (`HoldButton`, 900 ms, em `AssinarDialog`). O ato fica gravado no banco com pessoa, cargo, instante, revisão e delegação, e entra na trilha encadeada. Mas não há nada que a pessoa reconheça como "a minha assinatura", nem na tela nem na folha impressa.

O objetivo é um **componente de assinatura** que, no momento de assinar:

- **Para quem ainda não tem assinatura cadastrada:** pergunta se a pessoa quer **cadastrar uma** (desenha, guarda para as próximas vezes e já usa) ou **rabiscar só desta vez** com o mouse, o dedo ou a caneta.
- **Para quem já tem:** pergunta se quer **usar a cadastrada** ou **rabiscar agora**.

A imagem passa a acompanhar a assinatura na PT, na folha impressa e no detalhe da auditoria.

**Decidido (§9):**
- **Rubrica obrigatória:** toda etapa que pede assinatura exige a rubrica, incluindo Enviar e Reenviar, que assinam a Solicitação.
- **Fim do "segurar para assinar":** o `HoldButton` sai do app. O ato passa a ser confirmado pela própria rubrica.

## 2. O que não muda

- **Quem pode assinar:** as regras são as mesmas (cargo, escopo, separação de funções, delegação, etapa em curso, formulário completo), e quem decide continua sendo o banco.
- **Valor da assinatura:** continua vindo da **sessão autenticada** e da **trilha encadeada** (quem, quando, o quê). A imagem é a **marca visual** do ato, não um certificado digital. Essa diferença fica clara no texto da tela e no §8.
- **Assinaturas antigas:** continuam válidas, sem imagem ("assinada pelo sistema, sem rubrica").
- **Ações sem assinatura:** Parar, Devolver, Retomar e Prorrogar não pedem a marca.

## 3. A experiência

### 3.1 No diálogo de assinar (`AssinarDialog`)

Abaixo das conferências que já existem (formulário completo, bloqueios), entra o passo **"Sua assinatura"**:

| Situação | Opções (a primeira vem marcada) | Confirmar |
|---|---|---|
| Tem assinatura cadastrada | **Usar minha assinatura** (mostra a imagem) · Rabiscar agora | Botão "Assinar" (ou "Emitir", "Aceitar"…, conforme o verbo da etapa). Com a cadastrada, o botão mostra a miniatura da rubrica, para a pessoa ver o que vai assinar. |
| Não tem | **Cadastrar minha assinatura** (desenha; uma caixa "Guardar para as próximas vezes" vem marcada) · Rabiscar só desta vez | Botão "Assinar", ativo só com um desenho válido |

Não há mais "Segure para assinar". O gesto deliberado é escolher a rubrica e clicar no botão, sempre com a imagem à vista. Sem rubrica escolhida ou desenhada, o botão fica desativado e explica o porquê.

- **Rabiscar:** abre o quadro de desenho (§3.3) no próprio diálogo, sem outra janela. No celular, o quadro ocupa a largura toda.
- **Alternativa acessível:** quem não consegue desenhar (teclado, leitor de tela, tremor) tem **"Escrever meu nome"**. O nome da pessoa é desenhado com uma fonte manuscrita embutida e vira a imagem da mesma forma (decisão 4).
- **Delegação:** na assinatura por delegação, a marca é sempre a de **quem assina**. O nome do representado aparece no texto ao lado, como hoje.
- **Enviar e Reenviar** (que assinam a Solicitação) usam o mesmo passo.

### 3.2 Minha assinatura (menu da conta)

No menu da conta (SimControl, SPEC 033), entra o item **"Minha assinatura"**:

- **Ver a atual:** mostra a cadastrada, com a data.
- **Trocar:** desenha uma nova. A anterior fica guardada, mas sai de uso.
- **Remover:** a pessoa passa a ser perguntada de novo no próximo ato.
- **Quem pode cadastrar:** só a própria pessoa, na própria sessão. Nenhum administrador cadastra nem troca a assinatura de outra pessoa (evita falsificação). O administrador só pode **desativar** uma assinatura cadastrada (por exemplo, a pedido da pessoa), com motivo, e isso fica na trilha.

### 3.3 O quadro de desenho (`SignaturePad`, componente do design system)

- **Entrada:** Pointer Events (mouse, toque e caneta) com traço suavizado, espessura que varia com a pressão quando a caneta informa, e `touch-action: none` para a página não rolar enquanto se desenha.
- **Ações:** Limpar e Desfazer o último traço.
- **Desenho válido:** pelo menos 120 px de tinta no total e caixa mínima de 40 × 15 px; uma assinatura de um traço só vale. Ponto solto e risco reto curto não valem, e o motivo aparece em âmbar.
- **Saída:**
  - PNG com fundo transparente, recortado ao desenho com margem e normalizado para até 600 × 200 px, em tinta escura (`--foreground`);
  - funciona nos temas claro e escuro: é gravado em tinta escura e, no tema escuro, mostrado sobre um cartão claro;
  - tamanho típico de 5 a 20 KB, com limite de 200 KB.
- **Acessibilidade:** o quadro tem `role="img"` com rótulo, as ações são botões com nome, e "Escrever meu nome" fica sempre disponível.
- **Storybook:** estados vazio, desenhando, inválido, válido e só leitura.

## 4. Dados e API

### 4.1 Banco

- **Tabela nova `ptw.person_signature`** (só inclusão, como as outras de registro):
  - colunas: `unit_id`, `id`, `person_id`, `sha256` (o blob), `created_at`, `revoked_at`, `revoked_reason`;
  - no máximo uma ativa por pessoa (índice único parcial);
  - RLS por unidade; a API lê e grava só a da pessoa da sessão (desativar exige o grant de cadastro).
- **Duas colunas em `ptw.signature`:**
  - `mark_kind`: `cadastrada`, `desenho`, `nome` ou nulo (antigas);
  - `mark_sha256`: o blob da imagem.
- **A imagem é copiada no ato:** com "usar a cadastrada", o banco grava em `mark_sha256` o sha da cadastrada **naquele instante**. Trocar a assinatura depois não muda as assinaturas já feitas.
- **Arquivo da imagem:** é um `ptw.blob` como os anexos (endereçado por SHA-256, imutável, `image/png`).
- **Trilha:** o `audit_row` da assinatura passa a levar `mark_kind` e `mark_sha256` nos dados do evento, então a imagem fica presa à cadeia pelo hash.
- **Rubrica obrigatória (decisão 1):** o banco recusa assinatura nova sem `mark_kind` e `mark_sha256`, com um código `PTW` novo e a mensagem "Falta a sua rubrica para assinar". Por um gatilho na inclusão: as linhas antigas, sem marca, continuam válidas.
- **Fora da tela:** assinaturas feitas pelo sistema, como as de importação e de teste, também precisam de marca. A semente de demonstração passa a gerar uma rubrica de exemplo por pessoa.

### 4.2 API (OpenAPI)

- **`PUT /blobs/{sha256}`** (já existe): envia o PNG antes do ato.
- **`POST /permits/{id}/signatures` e `POST /permits/{id}/submit`:** o corpo ganha `mark`, com uma destas formas:
  - `{ "kind": "cadastrada" }`
  - `{ "kind": "desenho", "sha256": "…" }`
  - `{ "kind": "nome", "sha256": "…" }`
- **Conferências:** sem `mark`, vale a cadastrada da pessoa (e, sem cadastrada, o banco recusa com `PTW38`): a rubrica é sempre obrigatória. Desenho e nome sem SHA-256 são `400`. O banco confere que o blob existe, é PNG e tem até 200 KB (`23514`); o tamanho em pixels não é conferido no servidor (o app grava no máximo 600 × 200).
- **Rotas novas:**
  - `GET /me/signature`: a minha, com sha e data, ou 404.
  - `PUT /me/signature`: cadastrar ou trocar, com sha do blob.
  - `DELETE /me/signature`: remover a minha.
  - `POST /people/{id}/signature/revoke`: desativar com motivo; grant de cadastro.
  - `GET /signatures/{id}/mark`: a imagem de uma assinatura, para quem pode ver a PT.
- **Detalhe da PT (`PermitDetail`):** cada assinatura ganha `mark: { kind, url } | null`.

### 4.3 Núcleo e app

- **`core/signing.ts`:** sem mudança de regra. Só valida a forma de `mark` antes de enviar.
- **Porta de dados:**
  - `act({ kind: "sign", …, mark })` envia o blob e depois o ato;
  - na demonstração, guarda a imagem em memória (object URL), como os anexos.
- **Fila de Parar:** sem mudança (Parar não leva marca).

## 5. Onde a assinatura aparece

| Lugar | O que mostra |
|---|---|
| Etapas da PT | Ao lado de nome, cargo e hora, a imagem pequena (altura de 32 px), com ampliação ao clicar |
| Folha impressa (`PermitSheet`) | A imagem dentro da caixa da assinatura, com nome e hora abaixo; sem imagem, "assinado no sistema" |
| Auditoria, detalhe do evento | A imagem e o sha256 |
| Histórico da PT | Ícone indicando que há rubrica; a imagem fica no detalhe |

## 6. Segurança e privacidade

- **Dado pessoal:** a imagem da assinatura é tratada como dado pessoal. Só a vê quem pode ver a PT; a cadastrada só a própria pessoa (e a API, ao assinar). Ela não aparece em listas nem em buscas.
- **Sem retenção no navegador:** a imagem não fica no `localStorage`. O cache do app guarda só a URL autenticada.
- **Política de segurança:** as imagens vêm do próprio domínio, pelas rotas da API (`img-src 'self' blob: data:`, já permitido).
- **Retenção:** a imagem segue a da PT e a da trilha (5 anos ou mais). A assinatura cadastrada removida fica guardada inativa, porque assinaturas antigas apontam para ela.

## 7. Plano

| Fase | O quê | Tamanho |
|---|---|---|
| 1 | `SignaturePad` (DS, stories, testes de traço válido e exportação) e "Escrever meu nome" | Pequeno |
| 2 | Banco (tabela, colunas, gatilhos, RLS, trilha), OpenAPI, rotas e testes com banco; script de publicação | Médio |
| 3 | `AssinarDialog`, Enviar e Reenviar com o passo "Sua assinatura"; remover o `HoldButton` (componente, story e uso); "Minha assinatura" no menu da conta; demonstração em memória com rubricas de exemplo | Médio |
| 4 | Exibição nas etapas, na folha impressa e na auditoria; ajuste dos testes que assinam (API com banco, app e invariantes do banco passam a enviar rubrica); `DESIGN.md`, guia do projeto e conferência visual (390 a 1440 px, mouse, toque e caneta) | Pequeno a médio |

## 8. Texto que a pessoa lê

Uma linha discreta junto ao quadro:

> "A rubrica identifica visualmente o seu ato. A validade vem do seu acesso ao sistema e do registro auditado de quem assinou, quando e o quê."

Assim ninguém confunde a rubrica com certificado digital (ICP-Brasil), que fica fora do escopo (§10).

## 9. Decisões (04/12/2026)

1. **Rubrica obrigatória:** toda etapa que pede assinatura exige a rubrica, inclusive Enviar e Reenviar. O banco recusa assinatura nova sem ela. Não há configuração por planta.
2. **Fim do "segurar para assinar":** o `HoldButton` é removido. Com a assinatura cadastrada, basta escolher "Usar minha assinatura" e clicar em "Assinar", com a rubrica à vista.
3. **Ao cadastrar no próprio ato,** a caixa "Guardar para as próximas vezes" vem marcada.
4. **"Escrever meu nome"** fica sempre disponível como alternativa acessível.
5. **Desativar a assinatura cadastrada de outra pessoa:** só quem tem o grant de cadastro, com motivo e registro na trilha.

## 10. Fora do escopo

- Certificado digital (ICP-Brasil, PAdES), assinatura com PIN ou segundo fator: outra spec, se a planta exigir valor jurídico além da trilha.
- Assinatura do representado na delegação (sempre a de quem assina).
- Reconhecimento ou comparação automática de assinaturas.
- Assinatura sem conexão (a assinatura continua exigindo o servidor, como hoje).

## 11. Critérios de aceite

1. **Sem assinatura cadastrada:** o diálogo oferece "Cadastrar minha assinatura" e "Rabiscar só desta vez". Com "Guardar" marcado, a próxima assinatura já oferece "Usar minha assinatura".
2. **Sem segurar:** "Segure para assinar" não existe mais em nenhuma tela. Sem rubrica, o botão de assinar fica desativado com o motivo, e a API e o banco recusam o ato.
3. **Com assinatura cadastrada:** o diálogo oferece "Usar minha assinatura" e "Rabiscar agora". Trocar a cadastrada depois não muda as assinaturas antigas.
4. **Gravação:** a imagem fica gravada com a assinatura, aparece nas etapas, na folha impressa e na auditoria, e o sha dela está nos dados do evento da trilha.
5. **Quadro de desenho:** funciona com mouse, toque e caneta, de 390 a 1440 px. Desenho vazio ou inválido não habilita "Assinar". "Escrever meu nome" funciona só com teclado.
6. **Recusas da API:** imagem que não é PNG, grande demais ou de outra pessoa (`cadastrada` sem ativa) é recusada.
7. **Sem regressão:** as regras de assinatura, os testes do banco, da API e do app e as assinaturas antigas continuam como estão.

## 12. Resultados (04/12/2026)

**Banco** (`30_pt.sql`, `50_auditoria.sql`, `60_acesso.sql`; publicação `deploy/releases/2026-12-04-rubrica.sql`):
- **Tabela e funções:** `ptw.person_signature` com guarda (só a própria pessoa inclui; só desativar; nunca apagar), `ptw.my_signature_set`, `ptw.person_signature_revoke` e `ptw.mark_check`.
- **Assinatura:** colunas `mark_kind`/`mark_sha256` em `ptw.signature`. A rubrica é conferida no fim de `signature_before_insert`, depois das regras de quem pode assinar, então as recusas de sempre continuam com o código delas. Sem rubrica, `PTW38`.
- **Funções do ato:** `permit_sign` e `permit_submit` recebem a rubrica; nula = a cadastrada.
- **Trilha:** o evento `pt.assinatura` leva `rubrica` e `rubrica_sha256`; a rubrica cadastrada tem eventos `cadastro.pessoa.rubrica.*`.
- **Script de publicação:** conferido sobre o esquema anterior. Funções, colunas, gatilhos e permissões ficaram iguais aos de um banco novo, e rodar duas vezes não dá erro.

**API:**
- **Rotas novas:** `GET/PUT/DELETE /me/signature`, `GET /me/signature/image`, `POST /people/{id}/signature/revoke` (cadastro) e `GET /signatures/{id}/mark`.
- **Atos:** `mark` em `signPermit` e `submitPermit`; `mark` em cada assinatura do detalhe da PT.

**App:**
- **Componentes:** `SignaturePad` (DS, com stories), `SignatureChooser` e `MySignatureDialog`.
- **Diálogo Assinar:** passo "Sua assinatura", botão de um clique com a miniatura da cadastrada e pé fixo. O `HoldButton` foi removido.
- **Menu e acesso:** "Minha assinatura" no menu da conta; "Desativar rubrica" no Acesso do usuário.
- **Onde a rubrica aparece:** no carimbo da etapa, na folha impressa e no detalhe da auditoria.
- **Demonstração:** cada pessoa começa com uma rubrica de exemplo (o nome escrito).
- **Fonte:** Dancing Script embutida (`@fontsource/dancing-script`, OFL).

**Testes:**
- **Invariantes do banco:** 738 OK (antes 714), mais a corrida.
- **API com banco:** 278 aprovados, com a rubrica no ato, `PTW38`, minha rubrica e a desativação por quem cuida do cadastro.
- **App:** 552 aprovados, com o núcleo da rubrica, a porta da API e a demonstração.
- **Verificações:** `tsc`, `eslint`, build e `sync-shared --check` (43 arquivos) sem erros.
- **Conferência visual na demonstração (1280 e 390 px):** assinar com a cadastrada, rabiscar (o carimbo mostra o desenho), Minha assinatura (trocar) e detalhe da auditoria com a rubrica e o SHA-256.

**Testes que mudaram:** nos bancos de teste, um gatilho dá uma rubrica a cada pessoa criada. Os testes antigos assinam com a cadastrada, e os de rubrica a desativam quando precisam de uma pessoa sem ela.

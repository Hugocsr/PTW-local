# SPEC 022: Merge da revisão de UI/UX (branch `revisao-ux-ui`) preservando as funcionalidades

| | |
|---|---|
| Status | **Executada (01/12/2026)**, decisões do §8 pelo recomendado |
| Autor | Claude (Cowork), a partir do pedido de Hugo Silva |
| Data | 01/12/2026 |
| Origem | `Desktop\PTW\PTW-UI-UX\PTW-local-revisao-ux-ui (1).zip` (pasta `PTW-local-revisao-ux-ui`) |
| Destino | `PTW-local`, branch `ptw-sgi` |

## 1. Resposta curta

A revisão de UI/UX foi feita **sobre o nosso commit `a417ae4`** (SPECs 017 a 021), com 11 commits por cima (registro em `ptw-mockup-v2/docs/checklist-ajustes.md`). Ela mexe quase só no app: 85 arquivos alterados e 17 novos em `ptw-mockup-v2/src`, mais Storybook e documentação. **Banco, API e OpenAPI estão iguais aos nossos.**

Conferi a revisão como ela está: tipos, lint e os **506 testes do app passam**, e as telas trocadas mantêm a lógica (na maior parte, a mudança é de estilo e de textos que passaram pelo sistema de idiomas). Encontrei **6 pontos que precisam de ajuste** antes de publicar (§4) e **4 decisões de produto** que a revisão tomou por conta própria e convém confirmar (§8).

Também encontrei um problema do nosso lado: **algumas mudanças que eu entreguei nas últimas sessões não chegaram à sua pasta** (§5). Elas precisam voltar antes do merge, senão o merge "apaga" o que já foi decidido.

A abordagem recomendada: aplicar a revisão inteira como um commit sobre `ptw-sgi`, porque a base é a mesma e não há conflito de código. Depois, um segundo commit com os ajustes do §4 e a reconciliação do §5. As funcionalidades só mudam onde a nova UI exige (§6).

## 2. O que a revisão traz (resumo)

- **Fundamentos do design:** fonte Noto Sans, azul da marca `#1559cc` como padrão, cores de estado com contraste AA reforçado, nova escala de raios e tipografia, rolagem fina, modo escuro azul.
- **Moldura:**
  - `Page` fluido com largura máxima;
  - cabeçalho de página com ícone em todas as telas do menu;
  - nova barra lateral (`SideNav`), com logo "Permit One" e bloco da empresa no topo;
  - breadcrumb que trunca com dica e aprofunda em Modelos (Modelo › Versão N).
- **Primitivos `ui/`:** 19 componentes reestilizados e 7 novos (chip, segmented, side-nav, search-field, progress, radio-group, permit-one-logo).
- **Telas:**
  - `DataTable` com filtros "Todos", paginação sempre visível e linha inteira clicável;
  - tela da versão do modelo com faixa de resumo e abas;
  - Fluxo somente leitura em lista vertical;
  - Testar com progresso por etapa e "Resumo (JSON)";
  - Identidade visual dentro de **Configurações da empresa** (`#empresa`), com novos templates de cor.
- **Menu:**
  - Ativos, Modelos, Catálogos e Integrações juntos em **Configuração**;
  - grupos na ordem Operação, Configuração, Acesso, Governança;
  - "Gestão de Ativos" passa a se chamar "Ativos";
  - Identidade visual sai do menu e abre pela empresa (`#identidade` vira apelido de `#empresa`).
- **Idiomas:** sistema de tradução (`core/i18n`, cerca de 3.200 linhas de dicionário, pt-BR e inglês) e um seletor de idioma na barra superior.
- **Modo demonstração:** o editor de identidade funciona em memória (prévia e Aplicar) sem a API.
- **Storybook:** `.storybook/`, `stories/` e scripts `storybook` / `build-storybook`; só para documentação, não entra no app publicado.

## 3. Como foi conferido

1. **Base comum.** Comparei a revisão com o meu espaço de trabalho e com a sua pasta `PTW-local`, lendo os arquivos direto do seu computador. Os 85 arquivos que a revisão alterou estão, na sua pasta, exatamente como na base `a417ae4`: a revisão partiu do que está publicado.
2. **Servidor.** `db/schema`, `api/src` (fora 3 arquivos, ver §5) e `openapi.yaml` são idênticos.
3. **App da revisão:** `tsc -b` limpo, `eslint src` limpo, `vitest` com 52 arquivos e 506 testes passando.
4. **API da revisão:** `sync-shared --check` **falha** (§4, ponto 1).
5. **Leitura das telas trocadas.** Para cada recurso das SPECs 001 a 021, procurei a funcionalidade na versão nova. Exemplos: tipos de trabalho e prazo máximo no Escopo, "Prende o equipamento", ativar, importar e remover versões, Testar com pendências, Prorrogar, Parar, Retomar e Revalidar, verificação visual, QR do ativo, delegações, tags de situação, "Desabilitados agora", servidor fora do ar. Tudo continua presente; onde mudou, mudou só a forma de mostrar.

## 4. Ajustes obrigatórios antes de publicar

1. **Cópia do núcleo para a API fora de sincronia.** A revisão alterou `core/appearance.ts` e `core/brand.ts` no app e não atualizou as cópias em `ptw-server/api/src/shared/`. A API passaria a validar a identidade com a regra antiga, e o `check.sh` falha. Ajuste: rodar `sync-shared` e conferir que a API compila e passa os testes. Já testei: compila.
2. **Contrato da identidade.** A revisão criou a cor própria do botão (`colors.button`, no tema `cores.botao`). O `Brand` da OpenAPI tem `additionalProperties: false` e não conhece `button`. Na API real, salvar uma identidade com essa cor seria recusado ("Requisição fora do contrato"). Ajuste: acrescentar `button` opcional (mesmo padrão `#RRGGBB`) ao `Brand`, regerar os tipos e cobrir com um teste de rota.
3. **Fonte carregada do Google.** `index.css` importa a Noto Sans de `fonts.googleapis.com`. A política de segurança do site (`style-src 'self'`, `font-src 'self'` no Caddy) bloqueia esse endereço, e a instalação na planta deve funcionar sem internet. Na prática, a fonte nova nunca carrega. Ajuste: embutir a fonte no pacote (`@fontsource-variable/noto-sans`, servida pelo próprio app) e remover o `@import` externo.
4. **Endereços de imagem aceitos pela identidade.** Para o modo demonstração, a revisão passou a aceitar logo e símbolo como `data:`, como caminho começando com `/` e como `http(s)://` (`brandUrl`), além de pular a regra de nome de arquivo para esses casos. Com a API, a regra do servidor (OpenAPI) continua barrando, mas o app passa a montar URLs externas que a política de segurança bloqueia. Ajuste: aceitar `data:` e caminhos empacotados `/…` **só no modo demonstração** e nunca `http(s)` externo. A validação compartilhada continua a mesma no servidor.
5. **`DESIGN.md` desatualizado.** A revisão não mexeu no `DESIGN.md`, que pelas regras do projeto é a fonte única da interface e precisa estar igual ao código. Ele ainda descreve índigo `#4F46E5`, os templates antigos (Indigo, Azul, Verde, Vermelho, Preto), o menu antigo e a Identidade como item de menu. Ajuste: atualizar cores, fonte, templates, moldura, menu e breadcrumb, o bloco da empresa e o seletor de idioma (se ficar); e registrar no `AGENTS.md` as novas regras de navegação.
6. **Tela sem uso.** `components/registry/IntegrationsView.tsx` é um "em breve" que não está ligado a nada; a rota de Integrações continua usando a tela real (`features/visual-analysis`). Ajuste: remover, para ninguém ligar a tela errada depois.

## 5. Mudanças nossas que não estão na sua pasta (reconciliação)

Ao comparar a sua pasta com o meu espaço de trabalho, achei arquivos que eu entreguei e que chegaram à pasta **na versão antiga**. A cópia para o seu computador gravou um arquivo que ainda não tinha sido atualizado. A revisão partiu da sua pasta, então também não tem essas mudanças:

| Mudança | Arquivos | O que fazer |
|---|---|---|
| Token do fornecedor aceito com ou sem "Bearer" | `api/src/vision/providers/inteliperm.ts`, `api/test/vision-providers.test.ts` | Reentregar (testado; sem banco) |
| Teste da tela de Integrações numa unidade sem configuração | `api/test/vision.test.ts` | Reentregar (só teste) |
| Trocar o **delegante** de uma delegação agendada (decisão 3 da SPEC 003, revista em 25/11) | API `repo/delegations.ts`, `core/delegation.ts` (app e cópia da API), `delegations.test.ts`, `TESTES-DELEGACOES.md`, `specs/003…`, release 26/11 (`.md`/`.sql`), telas `DelegationsView` e `NewDelegationDialog` | Decisão 5 (§8) |
| Fundo da tela de login (`assets/login-bg.webp`) | `ptw-mockup-v2/src/assets/login-bg.webp` | Só vale se a decisão 2 mantiver o fundo |

Sobre o delegante: o **banco** (`26_governance.sql`) já permite a troca, e esse arquivo chegou certo. Faltam a API, as telas e os testes. No Supabase, se você rodou o script de 26/11 da sua pasta, a guarda ainda recusa a troca. A reentrega exige um pequeno script de banco.

Daqui em diante, toda entrega na sua pasta é conferida por comparação de conteúdo depois de gravada (ver §7, fase 4).

## 6. Funcionalidades que mudam por causa da nova UI (aceitas)

- **Navegação:**
  - Identidade visual sai do menu e abre por `#empresa`, com acesso igual ao de antes (`canEditModels`); `#identidade` continua funcionando;
  - Ativos, Modelos, Catálogos e Integrações ficam em Configuração;
  - o breadcrumb não mostra mais a seção do menu (que não é destino);
  - `navigation.test.ts` foi atualizado pela revisão.
- **Modelos:** a URL passa a apontar para a versão (`#modelos/<id>/<versão>`), e o breadcrumb vai até "Versão N".
- **Rótulo:** "Gestão de Ativos" passa a ser "Ativos" no menu e no detalhe.
- **Identidade visual:**
  - o padrão passa a ser Azul `#1559cc`; os templates passam a ser Azul, Esmeralda, Índigo, Uva, Laranja e Vermelho;
  - Verde e Preto saem da lista;
  - uma unidade que já salvou uma cor continua com ela, porque a cor é gravada, não o nome do template;
  - a planta pode definir uma cor própria para o botão (com o ajuste 2 do §4).
- **Testar (modelo):** pendências e o instantâneo em JSON viram "Resumo (JSON)", com progresso por etapa. As regras das pendências são as mesmas: falta de ativo, respostas e assinaturas elegíveis.
- **Demonstração:** o editor de identidade funciona sem a API (em memória).

## 7. Plano de execução

0. **Reconciliar (§5).** Reentregar as mudanças que faltam na sua pasta, conferindo o conteúdo gravado. Você faz um commit em `ptw-sgi`.
1. **Aplicar a revisão.** Copiar a árvore da revisão sobre `PTW-local`, sem `node_modules`, `Claude outputs` e arquivos de máquina. Inclui `.storybook`, `stories` e `docs`.
   - Nos arquivos do §5, manter a nossa versão e reaplicar, por cima, só o que a revisão mudou neles: nas duas telas de delegação, o estilo e os textos traduzidos.
   - Commit "Revisão de UI/UX (base a417ae4)".
2. **Ajustes obrigatórios (§4).** Sincronizar o núcleo, ajustar o contrato `Brand.colors.button`, embutir a fonte, limitar os endereços de imagem ao modo demonstração, remover `IntegrationsView` e aplicar as decisões do §8.
3. **Documentação.** `DESIGN.md`, `AGENTS.md` e o resultado desta spec. Release note sem script de banco, salvo a decisão 5.
4. **Verificação:**
   - `check.sh`: app (tipos, lint, testes) e API com o banco real, incluindo `sync-shared --check`;
   - **conferência por hash** de cada arquivo gravado na sua pasta contra o meu espaço de trabalho;
   - roteiro na homologação com capturas em 1440 px e 390 px: login, Dashboard (Sua vez, Desabilitados agora), Nova PT (seletor de local, QR, salvamento automático), PT (assinar, Parar, Retomar, Prorrogar, Revalidar, verificação visual), Solicitações, Ativos (QR do ativo), Modelos (Escopo com tipos de trabalho e prazo, Fluxo, Testar, ativar), Catálogos, Usuários, Grupos e Perfis, Delegações, Auditoria (cadeia), Integrações, empresa e identidade (salvar com a API), servidor fora do ar.
5. **Publicar.** O seu push. Supabase só se a decisão 5 for "reentregar a troca do delegante".

## 8. Pontos a decidir

1. **Seletor de idioma.**
   - (A) Esconder o seletor até a tradução cobrir tudo; o sistema de idiomas fica no código, pronto (recomendado). Hoje, ao escolher inglês, ficam em português a verificação visual, as mensagens do servidor (regras PTW), a folha impressa e partes das telas, e o próprio registro da revisão marca essa trilha como "deferida".
   - (B) Manter visível como está.
2. **Marca na tela de login e no topo da barra lateral.** A revisão troca o nome e o logo da planta (hoje "SafeTrail" com o tema da Actemium) pelo logo fixo do produto, "Permit One"; a marca da planta fica só no bloco da empresa e nas cores.
   - (A) Login com a marca da planta (nome e logo do tema), como hoje, e "Permit One" discreto no rodapé e no topo da barra (recomendado). O cliente reconhece o próprio ambiente e o produto continua assinado.
   - (B) "Permit One" no lugar da marca da planta, como na revisão.
   - (C) Só a marca da planta.
3. **Selo "Demonstração" na barra superior.** A revisão o removeu.
   - (A) Manter quando a instalação aceita entrar sem senha (modo demonstração), para ninguém confundir com o ambiente real (recomendado).
   - (B) Remover.
4. **Templates de cor que saem (Verde e Preto).**
   - (A) Aceitar a nova lista: quem já salvou mantém a cor (recomendado).
   - (B) Manter Verde e Preto na lista.
5. **Troca do delegante (§5).**
   - (A) Reentregar API, telas e testes, com um script curto para o Supabase (recomendado). Foi decidido em 25/11, e o banco já está pronto.
   - (B) Desistir: voltar `26_governance.sql` para a regra "o delegante não muda" e alinhar a spec 003.
6. **Storybook no repositório.**
   - (A) Manter `.storybook`, `stories` e as dependências de desenvolvimento; não entram na imagem publicada (recomendado).
   - (B) Deixar fora do repositório principal.

## 9. Fora do escopo

- Tradução completa para inglês: é uma trilha própria; aqui só se decide o seletor.
- Publicação do Storybook (Chromatic).
- Mudanças de comportamento além das listadas no §6.

## 10. Resultado da execução

**Decisões:** todas pelo recomendado (1A, 2A, 3A, 4A, 5A, 6A).

**Reconciliação (§5):** voltaram à pasta o token com ou sem "Bearer" (`inteliperm.ts`), o teste da tela de Integrações (`vision.test.ts`) e a troca do delegante: API (`repo/delegations.ts`), `core/delegation.ts` (app e cópia da API), testes, `TESTES-DELEGACOES.md` e `specs/003`. As duas telas de delegação foram unidas em três vias: base da pasta, a nossa troca do delegante e o estilo e os textos da revisão. O texto novo "Trocar o delegante limpa o delegado e a aprovação" entrou no dicionário (pt e en). O release de 26/11 ficou como estava, porque é histórico; o ajuste do banco vai num script novo.

**Revisão aplicada:** a árvore inteira da revisão, sem `node_modules`, `Claude outputs` e `.claude`, incluindo `.storybook`, `stories`, `docs` e `scripts/testar-dialogos.*`. `IntegrationsView.tsx` foi removido (§4, ponto 6).

**Ajustes (§4):**
1. `sync-shared` rodado: `core/appearance.ts`, `core/brand.ts` e `core/delegation.ts` iguais na API (`--check`: 41 arquivos iguais).
2. `Brand.colors.button` opcional na OpenAPI; tipos regerados na API e no app. Teste de rota: a cor própria do botão é gravada; logo `https://…`, `//host` e `data:` são recusados (400).
3. Fonte embutida: `@fontsource-variable/noto-sans` no lugar do `@import` do Google. `--app-font` padrão `'Noto Sans Variable', system-ui`, com a fonte da planta mandando quando o tema define uma (antes da correção, a revisão punha a Noto na frente e ignorava a fonte do tema). O `vite build` empacota os `.woff2` e não há referência a `googleapis` no pacote.
4. `LOCAL_IMAGE` (`/…` sem `//`, ou `data:image/…`) em `core/appearance.ts`: nunca `http(s)` nem `//host` (com teste).
5. `DESIGN.md` (cores do frontmatter, fonte, paleta, nova seção "Revisão de UI/UX") e `AGENTS.md` atualizados.

**Decisões aplicadas:**
- **1A:** `LANGUAGE_SWITCH = false` (`core/i18n/types.ts`); com ele desligado, o app sempre abre em pt-BR, mesmo que o navegador tenha guardado "en".
- **2A:** login com a marca da planta (`BrandLogo`, `BrandMark`, nome do tema) e "Permit One" com o símbolo no rodapé do cartão.
- **3A:** selo "Demonstração" quando os dados estão em memória ou a sessão permite trocar de pessoa sem senha.
- **4A:** nova lista de templates.
- **5A:** script `deploy/releases/2026-12-01-revisao-ux-ui.sql` (guarda da delegação e permissão da API). Testado num banco com a guarda antiga, a de 26/11 da pasta: depois do script, ficou idêntico a um banco novo. Pode rodar de novo.
- **6A:** Storybook mantido; `storybook build` conclui.

**Verificação:**
- App: `tsc -b` e `eslint` limpos; 52 arquivos e 506 testes; `vite build` ok.
- API: `tsc`, `eslint`, `sync-shared --check`; 264 testes com banco real (8 pulados, dependem do Docker).
- Capturas no modo demonstração e no login sem servidor, em 1440 e 390 px: login, Dashboard, empresa, Modelos, Integrações, Delegações, Nova PT e o apelido `#identidade`. A fonte Noto carregou em todas e não houve erro no console.
- Cada arquivo gravado na pasta foi conferido por hash.

**Limites:**
- O roteiro completo na homologação (§7, fase 4) depende do seu push e da publicação na Vercel.
- O aviso de pacote JavaScript acima de 500 kB no `vite build` vem do dicionário de idiomas e do código já existente; dividir o pacote fica para a trilha de desempenho.

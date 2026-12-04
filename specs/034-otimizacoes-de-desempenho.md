# SPEC 034: Otimizações de desempenho (API, SQL e índices)

| | |
|---|---|
| Status | **Executada (03/12/2026)**: lotes 1 e 2 (recortes 0b, 1, 2 a 6 e 3.5). Pendentes: 3.4 (contagem "Minhas" do Quadro), 3.9 (medição contínua) e a região Vercel × Supabase (0). |
| Autor | Claude (Cowork), a pedido de Hugo Silva |
| Data | 03/12/2026 |
| Base | `ptw-sgi` com as SPECs 030 a 033. Continua o programa `fabrica/specs/otimizacao-carregamento` (PERF-01 a 08), sem repetir o que já foi feito lá. |

## 1. Como foi medido

- **Banco:** PostgreSQL local com o esquema atual, carregado com `db/tests/invariants.sql` e `db/tests/bench.sql`: 100 mil PTs (10 mil abertas), 20 mil ativos e 300 mil eventos de auditoria encadeados.
- **API:** a API real (Fastify), apontada para esse banco, chamada endpoint por endpoint como a Marina (administradora), com o log do PostgreSQL ligado (`log_min_duration_statement = 0`). Para cada chamada, medi o tempo total, o número de instruções SQL, o tempo no banco e o tamanho da resposta.
- **Planos:** `EXPLAIN (ANALYZE, BUFFERS)` das consultas lentas, com o mesmo contexto da API (`set_context`, papel `ptw_api`), comparadas com a versão proposta.
- **Limites:**
  - medição local, sem rede entre a API e o banco. Na Vercel + Supabase cada ida e volta ao banco custa a latência da rede (seção 3.1);
  - o `bench.sql` não gera assinaturas, respostas nem anexos (seção 3.9).

## 2. Resultado da sondagem (2ª chamada de cada endpoint, ambiente aquecido)

| Endpoint | Tempo | SQL* | No banco | Resposta | Observação |
|---|---:|---:|---:|---:|---|
| `/session`, `/unit`, `/types`, `/people`… | 3–8 ms | 13–20 | ~1 ms | ≤ 4 KiB | Rápido no banco, mas com **11 idas e voltas** (3.1) |
| `/assets` | 14 ms | 13 | 10 ms | 16 KiB | ok |
| `/templates` | 22 ms | 37 | 4 ms | 22 KiB | Filhos da versão em **8 consultas seguidas** (3.6) |
| `/permits` (Quadro, todas) | **409 ms** | 21 | 395 ms | 63 KiB | `count(*) over ()` materializa as 100 mil (3.2) |
| `/permits?state=ativa` | 81 ms | 21 | 65 ms | 64 KiB | Mesmo padrão, menor |
| `/permits?q=…` (busca) | **1.623 ms** | 21 | 1.618 ms | 63 KiB | `OR` com `EXISTS` e funções sem índice (3.3) |
| `/permits/counts` | **928 ms** | 15 | 924 ms | 0 KiB | "Minhas" recalcula `my_permits` inteiro (3.4) |
| `/permits/mine` | **9.242 ms** | 19 | 8.634 ms | **40 MiB** | Detalhe completo de cada PT do conjunto (3.5) |
| `/audit/events?limit=50` | 87 ms | 14 | 82 ms | 36 KiB | `count(*)` na visão (3.7) |
| `/audit/facets` | 202 ms | 16 | 198 ms | 0 KiB | `distinct` e `max(seq)` na visão (3.7) |
| Detalhe da PT, histórico, delegações, grupos, perfis, aparência, catálogo | 3–6 ms | 14–39 | ≤ 2 ms | ≤ 2 KiB | ok |

\* O log conta `bind` e `execute` em separado. As idas e voltas reais são cerca de metade, e o mínimo por requisição é 11 (3.1).

O pior caso de `/permits/mine` e `/permits/counts` é da Marina no `bench`: ela tem cargo para assinar nas 10 mil abertas. Uma pessoa comum tem poucas dezenas, mas o custo cresce com o número de PTs em que a pessoa pode agir.

## 3. Achados e propostas, por impacto

### 3.1 Toda requisição faz 11 idas e voltas ao banco (o maior ganho na Vercel)

**O que acontece hoje** (registro do `GET /unit`):

1. Transação de autenticação (`session/auth.ts`): `begin` → `set_context` → leitura da sessão → situação da conta (`accountState`) → grupos e perfis (`person_access_sources`) → `commit`.
2. Transação dos dados (`db.withContext`): `begin` → `set_context` → `set_config('ptw.grants')` → consulta → `commit`.

**Por que pesa:** localmente, as 11 idas e voltas somam cerca de 1 ms. Mas o diagnóstico de 18/11 registrou a Vercel em `iad1` e o Supabase em `us-west-2`. Com cerca de 60–70 ms por ida e volta entre essas regiões, **só a estrutura da requisição custa ~700 ms**, antes de qualquer consulta.

**Tráfego de fundo, por aba aberta, mesmo sem interação** (`data/api/index.ts` e `App.tsx`):

| Chamada | Frequência | Por hora |
|---|---|---:|
| `/status` (servidor no ar e relógio) | a cada **5 s** | 720 |
| `/session` (atualiza as permissões) | a cada 20 s | 180 |
| Sincronização completa | a cada 30 s | 120 |

Cada uma dessas chamadas paga as 11 idas e voltas. Proposta: com o canal de eventos (SSE) aberto, `/status` pode ir para 15–30 s, porque a queda da conexão já avisa. Ele também pode ser respondido com uma única instrução, sem a transação de sessão. As permissões podem vir no mesmo canal de eventos em vez do `/session` periódico. Isso não muda a regra de que, sem servidor, nada é gravado (Parar preservado).

**Proposta:**

- **A. Uma função de entrada no banco** (`ptw.api_enter(unidade, hash_do_cookie, agora, inatividade, …)`, `security definer`): numa só instrução, faz o `set_context`, lê a sessão, confere prazo, inatividade e situação da conta e devolve as permissões de grupos e perfis. A regra continua a mesma: sessão vencida ou conta indisponível encerra a sessão e grava `sessao.expirada`, na mesma chamada.
- **B. Autenticação e dados na mesma transação**, e `ptw.grants` gravado dentro de `api_enter`, sem a instrução separada.

Resultado: **11 → 4 idas e voltas** (`begin`, `api_enter`, consulta, `commit`). Com o `begin` enviado junto da primeira instrução (pipeline do driver), seriam 3. Na Vercel isso dá **~450–550 ms a menos em toda chamada**.

**Antes de tudo, confirmar a região (PERF-05):** se a Vercel e o Supabase estiverem em regiões diferentes, colocá-los na mesma região reduz cada ida e volta de ~65 ms para ~2 ms. É a mudança de maior efeito, e não exige código.

### 3.2 Quadro: o total da página custa tanto quanto a página inteira

**Hoje:** `listBoard` usa `count(*) over ()` para o total. Para contar, o PostgreSQL junta e ordena **todas** as linhas do filtro, com ordenação em disco (`external merge`, ~13 MB), e só depois aplica o `LIMIT`. Medido: **437 ms** sem filtro de estado.

**Proposta:**

1. **Página:** ids da página primeiro, só com `permit`, ordem e `LIMIT`. Depois, as junções e o JSON (`HEADER_JSON`, nomes, ativos) apenas para essas 50 linhas.
2. **Total:** um `count(*)` separado, só no filtro, sem junções nem ordenação.

| | Hoje | Proposta |
|---|---:|---:|
| Página "todas" | 437 ms | 52 ms |
| Página "Em andamento" | 65 ms | 6 ms |
| Total de "Em andamento" | junto, no `count over` | 9 ms |

O total pode ser omitido quando a página já veio menor que o tamanho pedido.

### 3.3 Busca do Quadro: 1,6 s por causa de um `OR` que impede os índices

**Hoje:** o filtro `q` junta quatro condições com `OR`: `b.search like`, `EXISTS` em ativos, `search_text(template_name)` e `search_text(location_name)`. Com o `OR`, o PostgreSQL varre todas as PTs e, para cada uma, avalia o `EXISTS` e as funções. O índice trigram de `permit.search` fica sem uso.

**Proposta:** quatro ramos que usam índice, juntados com `UNION`:

- PTs pelo trigram de `permit.search`;
- ativos pelo trigram de `asset.search` → PTs via `permit_asset (unit_id, asset_id)`;
- modelos e locais pelo nome (tabelas pequenas) → PTs por `template_id`/`location_id`, que têm índice.

O resultado entra como `b.id in (…)`. Medido: **1.507 ms → 44 ms**. Ver também o índice de `template_id` em 3.8.

### 3.4 `/permits/counts`: o "Minhas" recalcula o conjunto inteiro

**Hoje:** `count(*) filter (where b.id in MINE_IDS)` executa `my_permits` e `permit_next_rows` sobre todas as PTs da pessoa a cada contagem: **922 ms** no pior caso. O app pede as contagens a cada sincronização.

**Proposta:**

- **Uma vez só:** contar o "Minhas" num CTE `materialized`, uma vez, e reaproveitar o resultado de `/permits/mine` quando a mesma tela já o pediu.
- **Função mais leve:** trocar `my_permits` + `permit_next_rows` por uma função `my_turn_ids(unidade, pessoa)` só de ids. Ela usa o mesmo critério de `permit_mine`, sem montar os rótulos de "quem move".

Meta: ≤ 50 ms no pior caso do `bench`.

### 3.5 `/permits/mine` devolve o detalhe completo de cada PT (40 MiB no pior caso)

**Hoje:** `listMine` monta o `PermitDetail` completo de cada PT do conjunto (assinaturas, respostas, anexos, revisões, prorrogações, ativos com ficha). O conjunto inclui as abertas em que a pessoa pode assinar. No `bench`, 10 mil PTs viraram 40 MiB em 9 s. O `updatedSince` ajuda nas sincronizações seguintes, mas não na primeira carga nem no reload.

**Proposta:**

- **Resumo na lista:** a Minha área recebe o mesmo resumo do Quadro (`PermitBoardRow`), que é o que os cartões mostram. O detalhe só vem ao abrir a PT, por `/permits/{id}`, como já acontece na tela da PT.
- **Teto por resposta:** paginar ou limitar, por exemplo 200 itens, com "ver todas" levando ao Quadro filtrado por "Minhas".
- **Contrato:** é uma mudança de contrato (`openapi.yaml`) e do app (`useMyWork`). O app ainda precisa de alguns campos do detalhe para decidir a "vez", como a etapa em curso e quem move, e esses campos já estão no `PermitBoardRow` (`currentStageId`, `next`, `mine`).

### 3.6 Modelos: filhos da versão em 8 consultas seguidas

**Hoje:** `loadChildren` (`repo/templates/read.ts`) busca etapas, assinaturas, Status da PT, separações e os três tipos de escopo uma consulta depois da outra. Na Vercel isso dá 8 idas e voltas, ~500 ms.

**Proposta:**

- **Uma consulta:** uma só, com `jsonb_agg` por versão;
- **Ou em paralelo:** disparar as 8 juntas (`Promise.all`) na mesma transação. O driver as envia em pipeline, numa ida e volta.

O mesmo vale para `loadCadastro` (importação e exportação) e para outros lugares com consultas seguidas e independentes.

### 3.7 Auditoria: contagem e filtros leem a visão com junções

**Hoje:** `count(*)`, `max(seq)` e `distinct split_part(action, '.', 1)` são feitos em `ptw.v_audit`. Ela junta pessoa, cargo, PT e ativo; o PostgreSQL não elimina essas junções (RLS nas tabelas juntadas) e varre as 300 mil linhas.

| Consulta | Na visão | Na tabela | Proposta |
|---|---:|---:|---|
| `max(seq)` | 137 ms | **0,1 ms** (índice) | Ler `ptw.audit_event` ou `audit_head` |
| `count(*)` sem filtro | 79–130 ms | 103 ms | Usar `audit_head` (a sequência não tem lacunas, então o total é o último `seq` menos o marcador de arquivamento) |
| Áreas (`distinct`) | 108–157 ms | — | Lista fixa no código (cadastro, pt, modelo, acesso, sessao, sistema, delegacao…), conferida por teste contra os gatilhos |

Com filtros, a contagem continua necessária, mas na tabela e sem as junções.

### 3.8 Índices

| Índice proposto | Por quê |
|---|---|
| `permit (unit_id, template_id)` | Filtro do Quadro por modelo, busca pelo nome do modelo (3.3) e "versão usada por PT" ao remover rascunho. Hoje é varredura de todas as PTs. |
| `permit (unit_id, version_id)` | Chave estrangeira sem índice: remover uma versão em rascunho confere as 100 mil PTs. |
| Nenhum para a ordem "por estado" | A ordem usa `CASE` (posição do estado). Com a página por ids (3.2), a ordenação das abertas custa ~6 ms; não compensa um índice de expressão. |

Também há chaves estrangeiras sem índice em `signature (unit_id, slot_id)`, `signature (unit_id, delegation_id)`, `permit (hold_by)`, `permit (resumed_by)`, `permit_team (role_id)`, `asset (type_id)` e outras. Elas só pesam quando o registro-pai é removido, o que é raro: pessoa e cargo são desativados, não apagados. **Não recomendo criá-las agora**, porque cada índice custa espaço e escrita. A exceção são as duas de `permit`, acima.

### 3.9 Medição contínua

- **Ampliar o `bench.sql`:** gerar assinaturas, respostas e anexos para as 100 mil PTs. Sem isso, `permit_current_stage`, `pending_slot` e `permit_missing` não são medidos com volume, e o `signature` (que vai a milhões de linhas) parece sempre pequeno.
- **Ativar `pg_stat_statements` no Supabase** (já disponível lá) e acompanhar as 20 consultas que mais somam tempo, antes e depois de cada mudança.
- **Repetir a sondagem desta spec** depois de cada recorte, com a mesma tabela.

## 4. Ordem recomendada

| # | O quê | Esforço | Ganho esperado | Risco |
|---|---|---|---|---|
| 0 | Confirmar e alinhar a região Vercel × Supabase (PERF-05) | Configuração | Maior de todos, em toda chamada | Baixo |
| 0b | Espaçar `/status` e `/session` com o SSE aberto (3.1) | Pequeno (app) | Menos 80% das chamadas de fundo | Baixo: a detecção de queda vem do SSE |
| 1 | 3.1: `api_enter` e uma transação por requisição | Médio (API + 1 função SQL) | ~450–550 ms por chamada na Vercel | Médio: mexe na autenticação; precisa dos testes de sessão |
| 2 | 3.3: busca por ramos indexados | Pequeno | 1,6 s → 44 ms | Baixo |
| 3 | 3.2: Quadro com página por ids e total separado | Pequeno | 437 → ~60 ms | Baixo |
| 4 | 3.7: auditoria na tabela e no `audit_head` | Pequeno | ~200 ms → < 10 ms | Baixo |
| 5 | 3.6: consultas em paralelo nos modelos | Pequeno | ~8 → 1 ida e volta | Baixo |
| 6 | 3.8: dois índices em `permit` | Pequeno (script SQL) | Filtros e remoção de rascunho | Baixo |
| 7 | 3.4 e 3.5: Minhas e contagens | Médio (contrato + app) | 9 s / 40 MiB → resumo paginado | Médio: muda o contrato e o app |
| 8 | 3.9: `bench` com assinaturas e `pg_stat_statements` | Pequeno | Visibilidade | Nenhum |

## 5. O que não muda

- **Regras no banco:** RLS por unidade, regras de PT no banco, auditoria encadeada, sessão conferida a cada requisição e revogação imediata. Nenhum cache de autorização, como exige o programa PERF.
- **Contrato:** respostas iguais, exceto em 3.5, que precisa de decisão e de mudança no app.

## 6. Critérios de aceite (por recorte)

1. A mesma sondagem da seção 2 mostra o ganho do recorte, com o mesmo `bench`.
2. A API passa nos testes com banco (272) e o app nos dele (536). Os invariantes do banco continuam passando.
3. No Preview, o tempo das chamadas no log da Vercel cai como previsto. O recorte 1 é medido antes e depois, no mesmo deploy de referência.

## 7. Resultados

### Lote 1 (03/12/2026): recortes 2 a 6, sem mudança de funcionalidade

Executados: 3.3 (busca), 3.2 (Quadro), 3.7 (auditoria), 3.6 (modelos) e 3.8 (índices). As respostas da API são as mesmas.

| Recorte | Antes | Depois | Como foi conferido |
|---|---|---|---|
| 3.3 Busca do Quadro | 1 507 ms | ~105 ms (página de 25, termo "bomba") | Mesmo número de PTs que a busca antiga para 10 termos (inclusive "a" e "painel", ~100 mil PTs) |
| 3.2 Quadro, "Todas" | 437 ms | ~75 ms (ids) + ~61 ms (total) | Teste do contrato ajustado ao SQL novo |
| 3.7 Auditoria, último evento | ~90 ms | ~1 ms | Lê `ptw.audit_event` |
| 3.7 Auditoria, pessoas do filtro | ~5–21 ms | ~2,5 ms | Nome buscado só para as pessoas distintas |
| 3.7 Auditoria, contagem sem busca | ~76–128 ms | ~65–96 ms | Ganho pequeno: a contagem ainda percorre os eventos do período |
| 3.6 Modelos | 7 consultas seguidas | 7 consultas enviadas juntas | Mesmo resultado; `loadCadastro` também junta tipos e listas |
| 3.8 Índices | varredura | ~4 ms (PTs de um modelo) | `permit_template_ix` e `permit_version_ix` |

- **Arquivos:** `api/src/repo/permits/read.ts`, `api/src/repo/audit.ts`, `api/src/repo/templates/read.ts`, `db/schema/30_pt.sql`, `deploy/releases/2026-12-03-desempenho.sql`, `api/test/permits.test.ts`.
- **Testes:** API com banco 272 aprovados; `tsc` e `eslint` limpos; `sync-shared --check` 43 arquivos iguais; invariantes do banco 714 OK. O script de publicação foi rodado duas vezes no banco de teste (pode ser repetido).
- **Auditoria:** a busca por texto continua na visão `v_audit`, porque usa o número da PT e o código do ativo.
- **Próximo:** recorte 1 (`api_enter`, uma transação por requisição), com os testes de sessão. Os recortes 0b, 3.4 e 3.5 aguardam decisão.

### Lote 2 (03/12/2026): recortes 1, 0b e 3.5

**3.1 · Uma transação por requisição.**

- **Sem função nova no banco:** a proposta previa `ptw.api_enter`. Ela não foi necessária: a sessão, a situação da conta e as fontes de permissão dos grupos vêm numa única consulta (`DbSessionStore.enter`), com o `set_context` enviado junto.
- **Transação retida:** a autenticação deixa a transação aberta para a rota (`requestScope` em `db.ts`). A primeira `withContext` da requisição a usa, com o próprio `set_context` (pessoa, cargo, motivo, `ptw.grants`). Esse contexto é uma instrução só, enviada junto com a primeira consulta da rota.
- **Idas e voltas por requisição:** 11 → 4 (`begin`; contexto + sessão; contexto + consulta; `commit`), duas delas com duas instruções enviadas juntas. Medido no banco local: `GET /unit` com 1 transação e 4 instruções. Com ~65 ms por ida e volta entre regiões, a estimativa é ~450 ms a menos por chamada; confirmar no log de desempenho do Preview.
- **Regras mantidas:** a sessão é conferida a cada requisição. Conta desativada derruba a sessão na hora, com `sessao.expirada` na trilha. Erro na rota desfaz tudo. Repetição por `40001`/`40P01`/`PTW12` abre uma transação nova. A negação gravada usa a transação retida quando a rota não chegou a usá-la.
- **Proteções:** fluxo de eventos e envio de arquivo não retêm a transação. A transação retida que ninguém pega em 250 ms é desfeita.

**3.5 · Minha área paginada.** `GET /permits/mine?pageSize=&page=` devolve as PTs que mudaram por último primeiro, com `total` e `nextPage`; sem `pageSize` o comportamento é o de antes. O app lê páginas de 200 e mostra "Mostrando N de M PTs da sua área · Carregar mais". Depois da primeira leitura, a sincronização segue por `updatedSince`, sem página.

| Pior caso do `bench` (11 825 PTs no conjunto) | Antes | Depois |
|---|---:|---:|
| Primeira leitura da Minha área | 9 s, 40 MiB | ~0,7–1,2 s, 0,67 MiB (200 PTs) |
| Cada "Carregar mais" | — | ~0,7 s, 0,67 MiB |

O tempo restante é o cálculo do conjunto (`my_permits`, ~0,8 s nesse caso), feito a cada página. As contagens dos blocos refletem as PTs lidas. O Quadro no segmento "Minhas" continua completo.

**0b · Consultas de fundo.**

- **`/status`:** a cada 30 s com o fluxo de eventos aberto; continua a cada 5 s sem o fluxo ou com Parar na fila. A queda do fluxo confere o servidor na hora.
- **`/session`:** a cada 60 s, em vez de 20 s. O aviso de `groups`/`people` no fluxo relê as permissões na hora; o foco e a navegação também.
- **Efeito por aba aberta:** `/status` + `/session` de 900 para 180 chamadas por hora; com a sincronização de 30 s (inalterada), o total de fundo vai de ~1 020 para ~300.

**Testes:**

- **API:** 276 aprovados com banco, incluindo `session-tx.test.ts` (uma transação, escrita com a pessoa da sessão, erro desfaz, conta desativada derruba) e a paginação em `permits.test.ts`.
- **App:** 538 aprovados, incluindo `mine-paging.test.ts` (páginas, delta sem página, intervalo de `/status`, queda do fluxo, aviso de grupos).
- **Verificações:** `tsc`, `eslint`, `vite build`, `sync-shared --check` (43).
- **Banco:** este lote não muda o banco.

**Fica para depois (3.4):** a contagem "Minhas" do Quadro (`/permits/counts`, ~0,9 s no pior caso).

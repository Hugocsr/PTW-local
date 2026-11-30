# SPEC 021: API em várias instâncias (Vercel) sem sobrecarregar o banco

| | |
|---|---|
| Status | **Executada (30/11/2026)** |
| Autor | Claude (Cowork), a partir da análise de lentidão da homologação pedida por Hugo Silva |
| Data | 30/11/2026 |
| Onde aparece | `api/src/routes/system.ts`, `api/src/config.ts`, `db/schema/60_acesso.sql` (`system_tick`, `tick_claim`) |

## 1. Resposta curta

Na Vercel a API roda em várias instâncias que sobem e descem o tempo todo. Duas coisas que foram desenhadas para um processo só passaram a pesar no banco:

1. **"API iniciada"/"API parada" na trilha a cada instância.** O relatório do Supabase mostrou `ptw.audit_system` com 65% do tempo total do banco (5.597 chamadas, cerca de 130 ms cada), porque cada evento entra na cadeia de auditoria e trava as outras gravações de trilha enquanto isso.
2. **O "minuto da API" em cada instância.** Expirar PTs e sessões e varrer as análises visuais rodava uma vez por minuto **por instância** (9.147 vezes no período).

Agora: "API iniciada" é gravada **uma vez por deploy**, "API parada" não é gravada nas instâncias da Vercel, e o trabalho do minuto é feito por **uma instância só** em cada minuto, coordenada pelo banco.

## 2. Como funcionava (conferido)

- `routes/system.ts`: ao subir, `recordStarted` grava `sistema.servidor.iniciado`; ao fechar, `recordStopped` grava `sistema.servidor.parado`; um `setInterval` de `tickMs` (60 s) chama `tick` (`expire_due`, `session_expire`, relógio) e `vision.sweep()`.
- `audit_system` grava o evento em todas as unidades do contexto, com hash encadeado.
- O Docker local roda um processo só: lá isso sempre esteve certo.

## 3. Proposta e decisões

1. **"API iniciada" uma vez por deploy.** Com o id do deploy (`VERCEL_DEPLOYMENT_ID`, ou `PTW_DEPLOY_ID` para outra plataforma), a primeira instância grava o evento com `deploy` nos dados; as demais encontram o evento e não gravam. Uma trava de transação (`pg_advisory_xact_lock`) evita que duas instâncias que sobem juntas gravem as duas. Não exige tabela nova (lê a própria trilha pelo índice `audit_action_ix`).
2. **"API parada" não é gravada com várias instâncias.** Uma instância que a Vercel recolhe não é a API parando; o evento só confundia a trilha. No Docker local continua gravado.
3. **Minuto do sistema coordenado pelo banco, não por Vercel Cron.** O pedido original sugeria Vercel Cron, mas a Vercel **só executa Cron em deploys de produção**: a homologação (Preview) ficaria sem expirar PTs. A coordenação pelo banco serve aos dois ambientes e ao Docker: tabela `ptw.system_tick` (uma linha por unidade) e `ptw.tick_claim(ms)`, que atualiza a linha de forma atômica só se o último minuto já passou (folga de 2 s). Quem ganha expira e varre; quem perde só confere o próprio relógio.
4. **Relógio por instância.** Cada instância tem o seu relógio; o desvio continua conferido em todas (consulta barata) e gravado no máximo uma vez por hora por instância, como antes.

## 4. Fora do escopo

- Mover banco ou funções de região (feito à parte: funções da Vercel em `pdx1`, junto do Supabase em `us-west-2`).
- Plano do Supabase (NANO). Reavaliar depois de medir com estas mudanças.

## 5. Resultado da execução

- **Banco:** `ptw.system_tick` (RLS por unidade, só `last_at` gravável pela API) e `ptw.tick_claim` em `60_acesso.sql`. `invariants.sql`: 699 verificações OK.
- **API:** `config.deployId`; `recordStarted` devolve se gravou; `recordStopped` não grava com `deployId`; `tick` devolve `claimed` e só expira quando ganha; a varredura das análises visuais só roda na instância que ganhou o minuto.
- **Testes:** driver falso (deploy grava uma vez, parada ignorada, minuto perdido não expira) e banco real (dois minutos seguidos: só o primeiro ganha; três "iniciada" simultâneas do mesmo deploy: uma só no banco). Suíte da API: 262 passam (o verificador portátil precisa de `PTW_TEST_VERIFIER` fora do Docker).
- **Publicação:** `deploy/releases/2026-11-30-minuto-do-sistema.sql` (rodar no Supabase antes do push), testado contra um banco sem as mudanças e comparado com um banco criado do zero (idêntico).
- **Conferir na homologação:** Auditoria › área Sistema: um "API iniciada" por deploy, com o id do deploy nos dados; no Supabase › Query Performance (depois de "Reset report"), `audit_system` deixa de ser a consulta mais cara.
- **Limite:** se a Vercel não expuser `VERCEL_DEPLOYMENT_ID` em tempo de execução da imagem, a API se comporta como antes para "iniciada/parada" (o minuto coordenado vale de qualquer jeito). A conferência acima mostra se o id chegou; se não, defina `PTW_DEPLOY_ID` nas variáveis do projeto.

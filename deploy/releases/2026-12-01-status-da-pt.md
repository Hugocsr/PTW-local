# Release 01/12/2026 · Catálogo de Status da PT (SPEC 025)

## O que muda

- **Configuração › Catálogos › Tipos › Status da PT:** nomes do processo de cada cliente, com cor (paleta de 8, sem verde nem vermelho). Nomes de estado do sistema são recusados. Cliente novo começa com o catálogo vazio.
- **Modelos › Fluxo:** cada etapa tem a área **Status da PT**, com "Ao chegar nesta etapa" e "Ao concluir esta etapa" (até 3 em cada). "+ Status › Novo status…" cria um status ali mesmo.
- **Onde aparece:** "Status do processo" na página da PT, coluna e filtro **Status** em Solicitações, cartões de Minha área, ficha impressa e Testar.
- **Só rótulo:** estados, transições, liberação do trabalho, travas e assinaturas não mudam.
- O pacote de modelo (exportar/importar) leva os status pelo nome e pela cor.

## Banco / Supabase (ANTES do push)

Rode `deploy/releases/2026-12-01-status-da-pt.sql` no SQL Editor do Supabase, **em duas etapas**:

1. Só a primeira instrução (`alter type ptw.type_family add value if not exists 'status';`) e confirme.
2. O restante (do `begin;` ao `commit;`).

O script não altera dados e pode ser rodado de novo. Pressupõe o script de hoje da SPEC 022 (`2026-12-01-revisao-ux-ui.sql`) já aplicado.

## Docker / Vercel

- Docker local: o banco do Docker é criado do `db/schema` só quando o volume é novo. Num volume que já existe, rode o mesmo script (duas etapas) no Postgres do Docker, depois `docker compose -f compose.yaml -f compose.ldap-test.yaml up -d --build --wait`.
- Vercel: push para `ptw-sgi` (depois do Supabase).

## Conferir na homologação

1. Catálogos › Status da PT: crie "Aguardando EHS" (troque a cor); tente "Ativa" (deve recusar).
2. Modelos › um modelo › Nova versão › Fluxo: na Solicitação, "Ao chegar" = Aguardando EHS; em outra etapa, "+ Status › Novo status…". Ative a versão.
3. Nova PT nesse modelo: "Status do processo: Aguardando EHS" na PT e na coluna Status de Solicitações; filtre por ele.
4. O bloco de estado e o "Trabalho liberado / não liberado" continuam iguais.

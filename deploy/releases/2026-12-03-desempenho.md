# Publicação 03/12/2026 · Desempenho, lote 1 (SPEC 034)

**Nada muda para quem usa:** as telas e as respostas da API são as mesmas, só mais rápidas.

- **Busca do Quadro:** de ~1,5 s para ~0,1 s com 100 mil PTs. Acha exatamente as mesmas PTs (escopo e número, ativo, modelo e local).
- **Quadro:** a página e o total são consultados separadamente; "Todas" cai de ~440 ms para ~140 ms.
- **Auditoria:** o último evento e a lista de pessoas do filtro passam a ler a tabela da trilha (de ~90 ms para ~1 ms e de ~20 ms para ~3 ms).
- **Modelos:** as sete leituras de uma versão (etapas, assinaturas, status, segregação e tipos) são enviadas juntas ao banco.
- **Banco:** dois índices novos em PTs, por modelo e por versão.

## Antes do push

Rode no editor SQL do Supabase, como `postgres`: `deploy/releases/2026-12-03-desempenho.sql`. O script só cria os índices e pode ser rodado de novo. A conferência no fim deve listar `permit_template_ix` e `permit_version_ix`.

## Testes

API com banco: 272 aprovados. `tsc` e `eslint` limpos. `sync-shared --check`: 43 arquivos iguais. Invariantes do banco: 714 OK.

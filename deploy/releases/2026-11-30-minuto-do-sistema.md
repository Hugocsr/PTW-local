# Publicação: API em várias instâncias sem sobrecarregar o banco (SPEC 021)

- **Pré-requisito:** banco com `2026-11-30-verificacao-visual.sql`.
- **Conteúdo:**
  - "API iniciada" gravada uma vez por deploy (não mais por instância da Vercel); "API parada" não é gravada na Vercel;
  - o trabalho do minuto (expirar PTs e sessões, varrer análises visuais) feito por uma instância só, coordenado pelo banco.
- **Banco hospedado (Supabase):** rodar `2026-11-30-minuto-do-sistema.sql` **antes** do push, numa transação só. Não altera dados existentes e não é reexecutável. Sem o script, o minuto da API falha (função inexistente) e PTs e sessões não expiram.
- **Local (Docker):** o esquema mudou; recrie o banco e semeie:

  ```
  cd ptw-server
  docker compose -f compose.yaml -f compose.ldap-test.yaml down -v
  docker compose -f compose.yaml -f compose.ldap-test.yaml up -d --build --wait
  docker compose -f compose.yaml -f compose.ldap-test.yaml -f api/compose.seed.yaml run --rm --build seed
  ```

- **Vercel:** nada a configurar; a API usa `VERCEL_DEPLOYMENT_ID`. Se o evento "API iniciada" da Auditoria não trouxer o id do deploy nos dados, essa variável não chegou à imagem: o minuto coordenado funciona igual, mas a "iniciada" volta a ser por instância.
- **Conferir:** Auditoria › Sistema mostra um "API iniciada" por deploy; no Supabase, Query Performance › Reset report e, depois de um tempo de uso, `audit_system` deixa de ser a consulta mais cara.

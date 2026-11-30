# Publicação: Verificação visual de painéis por foto (SPEC 020)

- **Pré-requisito:** banco com a publicação de 28/11 (`2026-11-28-tipos-de-trabalho.sql`).
- **Conteúdo:**
  - novo item de formulário "Verificação visual de painel" (foto, análise, conferência por pessoa);
  - Configuração › Integrações (liga, desliga e testa o serviço da unidade);
  - arquitetura plug-and-play: provedor trocável só no servidor (`api/src/vision/`), app isolado em `src/features/visual-analysis/`;
  - eventos de auditoria `anexo.analise.*` e `config.integracao.*`; pacote de modelo com `verificacao_visual`.
- **Integração desligada por padrão.** Nada muda para quem não ligar: `PTW_VISION_PROVIDER=none`, nenhuma unidade habilitada. Em produção, só ligar após a aprovação da segurança da informação.
- **Banco hospedado (Supabase):** rodar `2026-11-30-verificacao-visual.sql` **antes** do push (uma transação só). Não altera dados existentes e não é reexecutável. Sem o script, salvar respostas e ativar modelos falha (funções novas).
- **Local (Docker):** o esquema mudou; recrie o banco e semeie:

  ```
  cd ptw-server
  docker compose -f compose.yaml -f compose.ldap-test.yaml down -v
  docker compose -f compose.yaml -f compose.ldap-test.yaml up -d --build --wait
  docker compose -f compose.yaml -f compose.ldap-test.yaml -f api/compose.seed.yaml run --rm --build seed
  ```

- **Para usar o serviço de verdade (depois de aprovado):**
  - Docker: `compose.visao.yaml` (inclui o `visao-gateway`); o token vai em `secrets/visao_token` (arquivo fora do git).
  - Vercel: variáveis `PTW_VISION_PROVIDER`, `PTW_VISAO_URL` e `PTW_VISAO_TOKEN` (cifrada). Use um token de produção **separado** do usado em testes.
  - Depois: Configuração › Integrações › Testar conexão, e Habilitar.
- **Segredo:** o token nunca vai para código, repositório, log, banco ou navegador. O token do kit apareceu em texto puro num `.zip`: peça outro ao fornecedor para produção.
- **Conferir:** em Modelos, o tipo de item aparece na paleta (desabilitado enquanto o servidor não oferecer a análise); com o provedor falso de teste, foto → análise → conferência → a etapa só assina depois de conferir.
- **Limites:** a semântica de `pontuacao` e a lista de `classe_visual` do fornecedor são desconhecidas (a tela decide pelo estado); 3 análises por foto, 5 fotos por item, 500 por dia e unidade; o resultado é apoio à conferência, nunca decisão.

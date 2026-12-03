# Publicação 03/12/2026 · Desempenho, lote 2 (SPEC 034)

- **Uma transação por requisição:** a API confere a sessão e faz o trabalho da tela na mesma transação. As idas e voltas ao banco por chamada caem de 11 para 4. Na Vercel, com o banco em outra região, a estimativa é de ~0,45 s a menos em cada chamada. As regras de sessão não mudam: conta desativada derruba na hora, e erro desfaz tudo.
- **Minha área em páginas:** chegam primeiro as 200 PTs que mudaram por último. Uma faixa "Mostrando N de M PTs da sua área" oferece "Carregar mais". No pior caso medido, a abertura caiu de 9 s e 40 MiB para ~1 s e 0,7 MiB. Quem tem menos de 200 PTs na área não vê diferença.
- **Menos consultas de fundo:** com o canal de eventos aberto, a verificação do servidor passa de 5 s para 30 s (cai para 5 s se o canal cair ou houver Parar na fila). As permissões são relidas quando grupos ou pessoas mudam, e no mais a cada 60 s. Cada aba aberta faz ~300 chamadas de fundo por hora em vez de ~1 020.

## Banco

Este lote não tem script. O script do lote 1 (`2026-12-03-desempenho.sql`, índices) continua necessário se ainda não foi rodado.

## Testes

- **API:** 276 aprovados com banco.
- **App:** 538 aprovados.
- **Verificações:** `tsc`, `eslint`, build e `sync-shared --check` sem erros.

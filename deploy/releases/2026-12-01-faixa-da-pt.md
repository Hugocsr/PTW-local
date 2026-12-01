# Release 01/12/2026 · Faixa de cabeçalho da PT (SPEC 023)

## O que muda

- Na página da PT (e no rascunho que abre depois de "Salvar e continuar"), os dados (Local, Ativo, Janela, Modelo, Solicitante, Revisão) ficam em cima, na largura inteira. Abaixo deles ficam o estado, à esquerda, e a próxima ação, num cartão à direita.
- Tablet: dados em duas colunas, estado e ações lado a lado.
- Celular: estado → ações → dados. A barra fixa "Parar o trabalho" reserva espaço no fim da página (acabou o buraco no meio da faixa).

## Banco / Supabase

Nada a rodar.

## Docker / Vercel

Só o app mudou: rebuild normal (`docker compose -f compose.yaml -f compose.ldap-test.yaml up -d --build --wait`) ou push para `ptw-sgi`.

## Conferir na homologação

1. Nova PT → "Salvar e continuar": dados em cima, "Rascunho" à esquerda, "Próxima: … · Enviar (você)" com o botão e o motivo à direita.
2. A mesma página no tablet (modo retrato) e no celular.
3. Uma PT ativa no celular: o botão "Parar" do cartão e a barra fixa no rodapé, sem sobrepor o fim da página.

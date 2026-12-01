# SPEC 023 · Faixa de cabeçalho da PT: dados em cima, estado e ações lado a lado

Status: **Executada** (01/12/2026)

## 1. Contexto

Na página da PT (inclusive logo depois de "Salvar e continuar" na Nova PT, quando o rascunho abre), a faixa de cabeçalho tinha o estado e as ações numa coluna fixa de 22rem à esquerda, com os dados da PT ao lado. Na referência enviada (captura de 01/12/2026), a leitura muda:

1. os **dados** (Local, Ativo, Janela, Modelo, Solicitante, Revisão) numa grade de três colunas na largura inteira;
2. abaixo, o **estado** ("Rascunho · Ainda não enviada. · Trabalho não liberado.") à esquerda;
3. ao lado dele, a **próxima ação** ("Próxima: Marina · Enviar (você)", o botão "Enviar a PT" e o motivo do bloqueio).

## 2. Objetivo

Adotar esse arranjo sem mudar regra, texto, cor ou comportamento das ações, e deixá-lo correto em desktop, tablet e celular.

## 3. Decisões

| # | Decisão | Por quê |
|---|---------|---------|
| D1 | A partir de `md` (≥ 768 px): dados na largura inteira, depois duas colunas iguais (estado · ações). | É a referência; no tablet em pé (820 px) cada coluna ainda tem ~370 px, suficiente para o botão e o motivo. |
| D2 | Dados em 2 colunas no tablet e 3 a partir de `lg`. | 3 colunas abaixo de `lg` quebram Local e Modelo em muitas linhas. |
| D3 | No celular a ordem visual é **estado → ações → dados**. | Segurança: o que a pessoa pode ou deve fazer agora (inclusive Parar) vem antes das informações. Era a regra do DESIGN.md e continua. |
| D4 | Ordem no DOM sempre estado → ações → dados; a partir de `md` os dados sobem só visualmente (`md:order-first`). | Leitor de tela ouve o estado primeiro em qualquer largura; a grade de dados não tem elementos focáveis, então a ordem de foco não muda. |
| D5 | As ações ficam num cartão (borda, fundo `card`, 16 px), com rótulo de grupo "Próxima ação". | Na referência o bloco de ações é uma caixa própria ao lado do estado; o cartão alinha com a grade de dados acima. |
| D6 | Estado e cartão de ações com a mesma altura (o bloco de estado estica). Sem próxima pessoa nem ação (PT encerrada), o estado ocupa a linha toda. | Evita a "escada" visível na referência e um cartão vazio. |
| D7 | O espaço reservado para a barra fixa "Parar o trabalho" do celular vai para o fim da página (`pb-20` na página quando a barra existe). | Antes era um bloco de 64 px no meio da faixa, que abria um buraco entre o estado e os dados. |

## 4. Fora do escopo

- Textos, regras de elegibilidade, ordem dos botões, cores e o trilho de etapas.
- O formulário da Nova PT (antes de salvar) e a impressão (`PermitSheet`).

## 5. Implementação

- `ptw-mockup-v2/src/components/work/PermitDetailView.tsx`
  - A seção "Estado e ações da PT" vira coluna flexível: `ActionPanel` e depois `PermitFacts`.
  - `ActionPanel` devolve uma grade `md:grid-cols-2`: à esquerda `EstadoAutorizacao` + `ElectricalPanel`, à direita o cartão com `NextLine`, a primária, as secundárias, Parar e os motivos.
  - `PermitFacts`: `grid-cols-2 md:order-first lg:grid-cols-3`.
  - A barra fixa de Parar ganha `data-stop-bar`; a `Page` recebe `max-md:has-[[data-stop-bar]]:pb-20` no lugar do espaçador do meio.
- `ptw-mockup-v2/src/components/work/state.tsx`: `EstadoAutorizacao` aceita `className`.
- `DESIGN.md`: a regra da faixa de cabeçalho da PT (seção C) foi reescrita.

## 6. Verificação

- `tsc -b`, `eslint src`: sem erros.
- `vitest run`: 52 arquivos, 506 testes passando.
- Capturas no modo demonstração (Playwright) a 1440, 1280, 1024, 820 e 390 px nas PTs ativa (Parar), em análise (sem ação própria) e entregue (primária + Parar):
  - desktop e tablet: dados em cima, estado e ações lado a lado, mesma altura;
  - celular: estado, ações, dados, trilho; a barra fixa não cobre nada e não há buraco no meio.
- O rascunho não foi exercitado no modo demonstração: a memória não cria rascunhos (exige a API). Ele usa o mesmo componente; conferir na homologação.

## 7. Resultado

Entregue em 01/12/2026. Nada muda na API nem no banco: sem script do Supabase.

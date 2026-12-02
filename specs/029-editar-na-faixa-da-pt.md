# SPEC 029: "Editar" na faixa de cabeçalho da PT (fora do menu ⋯)

| | |
|---|---|
| Status | **Executada (02/12/2026)** |
| Autor | Claude (Cowork), a partir do retorno de Hugo Silva (captura de 02/12/2026) |
| Data | 02/12/2026 |
| Onde aparece | Página da PT (`PermitDetailView`): menu ⋯ do cabeçalho e cartão "Próxima ação" da faixa de cabeçalho (SPEC 023) |

## 1. Problema

Para alterar os dados de uma PT em rascunho ou devolvida (modelo, serviço, local, ativos, janela, equipe), o caminho é o menu **⋯** do cabeçalho: "Continuar editando" no rascunho e "Editar rascunho" na devolvida. Esse caminho tem três problemas:

- **A ação fica escondida.** O ⋯ é para ações raras; editar é o que o solicitante mais faz num rascunho.
- **A ação está longe do que ela muda.** Os dados ficam na faixa destacada (Local, Ativo, Janela, Modelo…), e o botão fica no canto oposto da tela.
- **O nome muda conforme o estado.** São dois rótulos para a mesma ação: "Continuar editando" e "Editar rascunho".

Hoje existe um segundo caminho, o botão "Editar" do cartão "Dados da solicitação" na aba Formulário (SPEC 018). Ele só aparece depois de rolar a tela.

## 2. Regra de quem pode editar (não muda)

`canEdit` = a pessoa é o **solicitante** **e** a PT está em **rascunho** ou **devolvida**. Depois do envio, os dados só mudam se a PT for devolvida.

Na captura (PT **em análise**, vista por Marina, que não é a solicitante), o botão **não aparece**. Isso segue a regra do Design System: ação não permitida é omitida, nunca mostrada desativada sem motivo. O aviso "Já enviada: para mudar estes dados, a PT precisa ser devolvida." continua no cartão "Dados da solicitação".

## 3. Proposta

### 3.1 Onde: no cartão "Próxima ação" da faixa destacada

O cartão já reúne o que **a pessoa da sessão** pode fazer nesta PT (SPEC 023): "Próxima: …", a primária, as secundárias e Parar. Editar é uma dessas ações, e quando ela existe a pessoa é justamente o solicitante, que também é quem envia.

Ordem, conforme a regra do DESIGN.md (estado → próxima → primária → secundárias → Parar):

```
┌ Próxima ação ───────────────────────────────┐
│ ✎ Próxima: Marina · Enviar (você)           │
│ [            Enviar a PT              ]     │  ← primária (como hoje)
│ [ ✎ Editar dados ]                          │  ← secundária, contorno (nova)
│ Bloqueado: … (motivo, quando houver)        │
└─────────────────────────────────────────────┘
```

- Botão **contorno** (`variant="outline"`) com ícone `Pencil` e o texto **"Editar dados"**. É o mesmo nome no rascunho e na devolvida, e diz o que muda: os dados da solicitação, não o formulário das etapas.
- Fica na **linha das secundárias** (`ROW_BTN`: divide a largura, 44 px de altura, quebra quando falta espaço), **antes** de Devolver, Prorrogar e Parar. Num rascunho só há ele; numa devolvida, também só ele, porque Parar não se aplica.
- **Sem servidor:** desativado, com o motivo apontando para o aviso do topo (`aria-describedby` no `DOWN_ID`), como Enviar.
- **Com Enviar bloqueado** ("Bloqueado: Janela encerrada", por exemplo), "Editar dados" continua **ativo**, porque editar é o jeito de resolver. O motivo do bloqueio fica embaixo da primária, como hoje.
- Abre a mesma tela de hoje (`NewPermitView` com `onBack`), e o retorno volta para a PT.

### 3.2 Menu ⋯

- Saem "Continuar editando" e "Editar rascunho".
- Ficam "Imprimir em branco" e **"Excluir rascunho"**: ação destrutiva, com confirmação, continua no ⋯, como manda o DESIGN.md.

### 3.3 Cartão "Dados da solicitação" (aba Formulário)

O botão "Editar" desse cartão continua, porque fica junto dos dados que a pessoa está lendo, e passa a se chamar **"Editar dados"**, como na faixa. Fica um nome só.

### 3.4 Celular

No celular a faixa já mostra o estado e o cartão de ações antes dos dados (SPEC 023). "Editar dados" fica abaixo de "Enviar a PT", em largura total.

## 4. Fora do escopo

- Permitir editar depois do envio, ou deixar outra pessoa editar.
- Edição em linha dos dados na própria faixa: a edição continua sendo a tela de rascunho, com salvamento automático (SPEC 014).

## 5. Critérios de aceite

1. Solicitante com a PT em rascunho: "Editar dados" aparece no cartão "Próxima ação", abaixo de "Enviar a PT", e abre a edição; o retorno volta à PT.
2. Solicitante com a PT devolvida: o mesmo botão, o mesmo nome.
3. Outra pessoa, ou PT em qualquer outro estado: o botão não aparece (como na captura).
4. O menu ⋯ não tem mais "Continuar editando" nem "Editar rascunho"; "Excluir rascunho" continua lá.
5. Sem servidor: o botão aparece desativado e aponta para o aviso.
6. Com Enviar bloqueado: "Editar dados" continua ativo.
7. O botão do cartão "Dados da solicitação" passa a se chamar "Editar dados".
8. Nada muda no banco nem na API.

## 6. Testes (quando executar)

- **Componente:**
  - visibilidade do botão por pessoa e estado (rascunho/devolvida e solicitante × outros);
  - o menu ⋯ sem os dois itens;
  - desativado sem servidor;
  - ativo com Enviar bloqueado.
- **Visual:** capturas em 1440, 820 e 390 px (rascunho do solicitante; PT em análise vista por outra pessoa).

## 7. Documentação

`DESIGN.md`, na regra da faixa de cabeçalho da PT: "secundárias: **Editar dados** (solicitante, rascunho ou devolvida), Devolver, Prorrogar e, por último, Parar"; menu ⋯ da PT: "Imprimir em branco" e "Excluir rascunho".

## 8. Estimativa

Cerca de 2 horas, só no app.

## 9. Resultado da execução (02/12/2026)

- **`PermitDetailView`:**
  - `ActionPanel` recebe `onEdit` (só quando `canEdit`) e mostra **"Editar dados"** na linha das secundárias, antes de Devolver, Prorrogar e Parar;
  - desativado sem servidor, com `aria-describedby` no aviso (`pt-down`);
  - ativo quando Enviar está bloqueado;
  - o menu ⋯ ficou com "Imprimir em branco" e "Excluir rascunho".
- **`RequestDataCard`:** o botão passou a se chamar "Editar dados".
- **DESIGN.md:** ordem das secundárias e conteúdo do ⋯.
- **Verificação:**
  - tsc e eslint limpos; 54 arquivos e 527 testes;
  - no modo demonstração (rascunho de Ricardo), em 1440 e 390 px: "Editar dados" abaixo de "Preencher e enviar a PT", o ⋯ sem os itens de edição, e o clique abre "Editar rascunho".

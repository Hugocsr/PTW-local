# SPEC 026: Campos do cadastro de Ativos no formulário da PT

| | |
|---|---|
| Status | **Proposta, não implementar ainda.** Recomendação: **não fazer como pedido**; fazer só a versão reduzida (§7, opção A) quando um cliente disser quais campos quer |
| Autor | Claude (Cowork), a partir do requisito de Hugo Silva |
| Data | 01/12/2026 |
| Onde mexeria | Modelos › Escopo/Fluxo (configuração por versão), Nova PT e Dados da solicitação, página da PT, ficha impressa, `permit_submit`, `permit_asset`, pacote `ptw.modelo/1` |

## 1. Resposta curta

O pedido tem três partes. Duas são seguras e uma é perigosa:

| Parte do pedido | Risco | Veredito |
|---|---|---|
| Escolher, por modelo, quais campos do ativo aparecem | Baixo | Pode fazer |
| Mostrar esses valores na solicitação, trocando quando o ativo muda | Baixo, **se** for só leitura e for **congelado no envio** | Pode fazer, com o congelamento |
| "Preencher automaticamente" e mostrar sempre "as informações atualizadas do ativo" | **Alto**: muda quem assina, mexe na trilha de auditoria e no que foi assinado | **Não fazer** |

Além disso, o ganho é pequeno com o cadastro de hoje. O equipamento tem só **4 campos visíveis**: fabricante, modelo, número de série e status operacional. Tem também os campos de proteção, que só existem nos dispositivos de proteção. A PT já mostra o nome e a tag do ativo em três lugares.

**Recomendação:** não implementar o pedido literal. Se houver um cliente pedindo um campo concreto, fazer a opção A da §7: um bloco **"Dados do ativo"** somente leitura, configurado por versão do modelo, ao vivo enquanto a PT é rascunho e **congelado ao Enviar**. Sem cliente pedindo, adiar.

## 2. Como funciona hoje (conferido no código)

| Item | Hoje |
|---|---|
| Campos do ativo | Colunas fixas: tag (`code`), nome, apelidos, tipo, locais e situação. Mais a ficha `attrs` (JSON de até 8 KiB, chaves definidas em `core/assetAttrs.ts`). |
| Campos visíveis da ficha do equipamento | `fabricante`, `modelo`, `nserie` e `statusOp` (`EQUIPMENT_FIELDS`) |
| Campos SAP escondidos (SPEC 004) | `equnr`, `tplnr`, `catSap`, `ninv`, `kostl`, `iwerk`, `ingrp`, `dataAquis`, `matnr`. Ficam guardados, mas a tela não mostra. |
| Ficha de proteção (`attrs.protecao`) | `tipo`, `principio`, `bypass` (procedimento), `sistema` e `classeRisco`. Só existe em dispositivos de proteção. |
| Ativo na PT | Nome e tag na grade de dados, em "Dados da solicitação" e na ficha impressa. Uma PT pode ter **vários** ativos (`assetIds`). |
| Formulário da PT | Congelado no envio (`form_snapshot`, por SHA-256). As respostas são de quem preencheu e a assinatura atesta a revisão. |
| Histórico do ativo | O ativo não tem versões. Uma mudança de ficha só fica na trilha (`cadastro.ativo.alterado`, com o antes e o depois). |
| Modo servidor | O app não carrega todos os ativos: busca os que a tela precisa (`addAssets`). |

## 3. O que o pedido mudaria e por que parte dele é grave

### R1 · "Informações atualizadas do ativo" depois do envio (grave)

A PT é um registro assinado. Quem aprova, emite e aceita no campo atesta o que estava na tela. Se o bloco mostrar o cadastro **ao vivo** depois do envio, uma PT já emitida passa a mostrar outra coisa. Exemplo: o "procedimento de bypass" ou a "classe de risco" foram editados depois da assinatura.

Consequências:
- A tela e a ficha impressa deixam de bater com o que foi assinado.
- A auditoria não consegue mostrar o que cada pessoa viu sem reconstruir o cadastro pela trilha.
- Isso contraria a regra do produto de que o formulário congela no envio.

**Mitigação obrigatória:** ao vivo só em rascunho e em devolvida. Ao Enviar (e ao Reenviar), os valores são copiados para a PT. Depois disso, mostra-se a cópia. Se o cadastro mudar, aparece só um aviso ("O cadastro do ativo mudou depois do envio"), sem trocar o valor.

### R2 · "Preencher automaticamente" itens do formulário (grave: não fazer)

Se o valor do ativo virar **resposta** de um item do formulário, acontecem três coisas:

1. **A resposta deixa de ser de alguém.** Hoje toda resposta tem autor e entra na trilha como ato de uma pessoa (`pt.resposta`). Uma resposta preenchida pelo sistema, sem ninguém conferir, enfraquece o registro de segurança.
2. **Muda quem assina.** Exemplo real do modelo de Desabilitação de intertravamento: as assinaturas "Autoriza a desabilitação classe 1 a 4" são obrigatórias **conforme a resposta do item "Classe"** (`requiredWhen`). Preencher a Classe a partir de `protecao.classeRisco` decidiria, sem ninguém responder, qual nível hierárquico aprova. Se o cadastro estiver errado ou desatualizado, a PT vai para o aprovador errado.
3. **Interfere nas regras do formulário**: condições ("mostrar quando"), opções que impedem a etapa (`PTW16`), a política elétrica e a validação de obrigatórios. O pedido exige "não interferir nos demais campos e regras", e isso não é possível com o preenchimento automático.

**Decisão recomendada:** os dados do ativo **nunca** viram resposta nem entram em regra. Se no futuro um cliente quiser evitar redigitar um item, a opção B (§7) mostra o valor do cadastro **como sugestão ao lado do item**. A pessoa confirma com um toque, e a resposta continua sendo dela.

### R3 · Vários ativos na mesma PT (moderado)

"Após a seleção do ativo" pressupõe um ativo. Uma PT pode ter vários. O bloco precisa ter uma linha por ativo, ou uma tabela de ativo × campo. Mais de 3 ativos com 5 campos já fica pesado no celular.

### R4 · "Identificar automaticamente os campos existentes" (baixo)

Os campos da ficha são definidos no código (`core/assetAttrs.ts`), não pelo cliente. A lista é fixa e pequena. O pedido não traz campos novos ao cadastro. Mostrar os campos SAP hoje escondidos é uma decisão à parte (§8, ponto 3).

### R5 · Qualidade dos dados (moderado, de produto)

Nas fichas importadas, fabricante, modelo e série costumam vir vazios ou desatualizados. Um bloco cheio de "—" passa a impressão de PT incompleta. Um valor errado vindo do cadastro ganha autoridade por estar impresso na PT.

### R6 · Custo de manutenção (moderado)

A configuração e a cópia congelada afetam:
- **Banco:** versão do modelo e envio.
- **API:** contrato e leitura.
- **App:** configuração, Nova PT, página da PT, impressão e Testar.
- **Pacote de modelo:** passa a levar a configuração.
- **Auditoria.**

O valor que isso entrega é pequeno com o cadastro de hoje.

## 4. Riscos em resumo

| # | Risco | Gravidade | Com a opção A |
|---|---|---|---|
| R1 | PT emitida mostrando cadastro diferente do assinado | Alta | Eliminado (cópia no envio) |
| R2 | Preenchimento automático decidindo aprovador e regras | Alta | Eliminado (nunca vira resposta) |
| R3 | Vários ativos | Média | Tratado (uma linha por ativo) |
| R4 | Lista fixa de campos | Baixa | Aceito |
| R5 | Dados vazios ou desatualizados com aparência de oficiais | Média | Atenuado (rótulo "Do cadastro do ativo", com a data da cópia) |
| R6 | Custo em várias camadas para pouco ganho | Média | Aceito só com cliente pedindo |

## 5. Objetivo (se for feito)

Mostrar, na solicitação e na PT, dados do cadastro dos ativos escolhidos, configuráveis por versão de modelo, sem que ninguém precise redigitar o que serve só para consulta. Nenhuma regra, resposta ou assinatura muda.

## 6. Escopo da opção A (recomendada se for fazer)

**Dentro**

1. **Configuração por versão.** Em Modelos › Escopo, a seção **"Dados do ativo na PT"** lista os campos disponíveis com uma caixa cada: Tag, Nome, Tipo, Fabricante, Modelo, Nº de série, Status operacional, Tipo de proteção, Princípio de ação, Sistema de controle, Classe de risco padrão e Procedimento de bypass. A lista vem de `core/assetAttrs.ts`. A configuração fica gravada na versão (`template_version.asset_fields text[]`, com as chaves conferidas pelo banco). Ela congela com a versão e vai na cópia da versão e no pacote (`modelo.dados_do_ativo`).
2. **Na Nova PT e em "Dados da solicitação"** (rascunho e devolvida): logo depois da escolha dos ativos aparece o bloco somente leitura **"Do cadastro do ativo"**, com uma linha por ativo e os campos marcados. Campo vazio aparece como "—". O bloco muda na hora quando o ativo muda. No modo servidor, o app busca o ativo pela API se ainda não o tem.
3. **Congelamento no envio:** `permit_submit` copia os campos para `permit_asset.sheet` (jsonb), com a data da cópia. O Reenvio de uma devolvida copia de novo. A cópia entra na trilha (`pt.ativo.alterado`, com o antes e o depois).
4. **Depois do envio:** a página da PT e a ficha impressa mostram a cópia, com "Do cadastro do ativo em dd/mm hh:mm". Se o cadastro mudou depois, aparece o aviso "O cadastro deste ativo mudou depois do envio" com o link para o ativo. O valor mostrado não muda.
5. **Testar** do modelo: mostra o bloco com o ativo escolhido no teste.
6. **Documentação:** DESIGN.md, MODELO.md, nota de versão e script do Supabase (coluna na versão e em `permit_asset`, mais o ajuste em `permit_submit`).

**Fora**

- Preencher itens do formulário (respostas) com dados do ativo. É a recomendação deste documento: não fazer (R2).
- Usar dados do ativo em condição, bloqueio, assinatura obrigatória ou política elétrica.
- Campos novos no cadastro de ativos, ou campos definidos pelo cliente.
- Mostrar os campos SAP escondidos (§8, ponto 3).

## 7. Opções

| Opção | O que é | Risco | Esforço | Recomendação |
|---|---|---|---|---|
| **A** | Bloco somente leitura, configurado por versão, ao vivo no rascunho e congelado no envio | Baixo | ~2 dias (banco + API + app + testes) | **Fazer só com cliente pedindo campos concretos** |
| B | A + "Sugestão do cadastro" ao lado de um item do formulário ligado a um campo do ativo; a pessoa toca "Usar" e a resposta é dela | Médio (exige ligação item ↔ campo no editor; não pode ligar itens que decidem assinatura ou bloqueio) | +1,5 dia | Só depois de A, se o cliente pedir para não redigitar |
| C | O pedido literal: valores sempre atualizados e itens preenchidos automaticamente | **Alto** (R1, R2) | ~3 dias, mais revisão de regras | **Não fazer** |
| D | Não fazer agora | Nenhum | 0 | **Recomendado enquanto nenhum cliente nomear os campos** |

## 8. Pontos para decidir

| # | Pergunta | Recomendação |
|---|---|---|
| 1 | Fazer agora? | **D** (adiar) até um cliente dizer quais campos quer ver na PT. Se houver, **A**. |
| 2 | Congelar no envio? | **Sim, obrigatório.** Sem congelar, a PT mostra o que ninguém assinou (R1). |
| 3 | Mostrar campos SAP escondidos (EQUNR, centro de custo…)? | Não. Foram escondidos de propósito na SPEC 004. Se um cliente pedir, entram na lista como opção, com aviso. |
| 4 | Ficha de proteção (bypass, classe de risco) no bloco? | Sim, só como consulta. A Classe da PT continua sendo **respondida** no formulário, porque decide quem aprova. |
| 5 | Mais de 3 ativos | Tabela até 3; acima disso, os 3 primeiros e "Ver todos (n)". |

## 9. Critérios de aceite (opção A)

| Critério do pedido | Como fica |
|---|---|
| Campos do ativo disponíveis para configurar no modelo | Lista fixa de `core/assetAttrs.ts` no Escopo da versão |
| Selecionar individualmente | Uma caixa por campo |
| Específica por modelo | Por versão do modelo, congela com ela |
| Ao escolher o ativo, os campos aparecem | Bloco "Do cadastro do ativo" na Nova PT e em Dados da solicitação |
| Valores atualizados do ativo | Atualizados **até o envio**; depois, a cópia assinada e um aviso se o cadastro mudou (**diferença intencional**, R1) |
| Trocar o ativo atualiza | Sim, enquanto rascunho ou devolvida |
| Não interferir nos demais campos e regras | Garantido: nunca vira resposta nem entra em regra (R2). Teste de arquitetura igual ao da SPEC 025. |
| "Evitar preencher manualmente" | Atendido para o que é consulta. Para itens que são respostas, **não atendido de propósito** (R2); a opção B cobre depois, com confirmação da pessoa. |

## 10. Casos de teste (se A for feita)

1. A versão grava e lê `asset_fields`; uma chave desconhecida é recusada (banco); a configuração congela com a versão ativa.
2. Rascunho: trocar o ativo troca o bloco; dois ativos dão duas linhas; campo vazio aparece como "—".
3. Enviar copia para `permit_asset.sheet` e grava `pt.ativo.alterado`. Mudar o cadastro depois não muda a PT, mostra o aviso e a ficha impressa sai com a cópia.
4. Devolver e Reenviar copia de novo.
5. Nenhuma resposta (`permit_answer`) é criada pelo bloco. O redutor e as regras não leem `asset_fields` nem `sheet` (teste de arquitetura).
6. O pacote exporta e importa `dados_do_ativo`.
7. No modo servidor, o ativo é buscado pela API quando falta na memória.

## 11. Conclusão

Feito ao pé da letra, o pedido faria a PT deixar de ser o que foi assinado e deixaria o cadastro decidir, sem ninguém responder, quem aprova uma desabilitação de intertravamento. **Recomendo não fazer essa parte.**

A parte útil e segura é um bloco de consulta congelado no envio. Ela custa cerca de 2 dias e só se paga se algum cliente disser quais dados do ativo quer ver na PT. Até lá, recomendo adiar.

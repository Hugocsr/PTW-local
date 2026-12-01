# SPEC 025: Catálogo de Status da PT (rótulos do processo do cliente)

| | |
|---|---|
| Status | **Executada (01/12/2026), com as recomendações A da §11** |
| Autor | Claude (Cowork), a partir do requisito de Hugo Silva |
| Data | 01/12/2026 |
| Onde aparece | Configuração › Catálogos (grupo **Tipos**), Modelos de PT › Fluxo (cartão da etapa), página da PT, Solicitações de PT, Dashboard, ficha impressa |

## 1. Resposta curta

Cada cliente passa a ter um catálogo **Status da PT**: nomes e cores do **seu** processo, como "Aguardando EHS", "Em bloqueio" ou "Liberada pela operação". No Fluxo do modelo, cada etapa recebe um ou mais desses status, separados em dois momentos: **ao chegar na etapa** e **ao concluir a etapa**. A PT mostra o status de negócio **calculado** a partir da trilha de etapas que já existe.

Nada é gravado na PT, e o status não entra em nenhuma regra. Os estados internos (Rascunho, Em análise, Emitida, Ativa, Suspensa, Entregue, Encerrada, Cancelada, Expirada, Devolvida) e a indicação "Trabalho liberado / não liberado" continuam iguais, no mesmo lugar e com a mesma prioridade visual.

## 2. Como funciona hoje (conferido)

| Item | Hoje |
|---|---|
| Estado da PT | `ptw.permit.state` (10 estados fixos, `core/permitState.ts`). As transições (`NEXT`) e a liberação (`workRelease`) dependem dele. |
| Onde o estado aparece | Bloco `EstadoAutorizacao` na página da PT (único lugar, DESIGN.md), coluna "Estado" em Solicitações, cartões do Dashboard, Gestão de Ativos, ficha impressa |
| Etapas | `ptw.stage` por versão do modelo: nome livre, `kind` opcional (âncoras do ciclo de vida: solicitação, emissão, aceite no campo, entrega, aceite da área) e etapas livres. A trilha (`StageRail`) marca cada etapa como feita, atual, pendente ou não feita. |
| Catálogos de tipos | `ptw.type_def` com `family` em `local`, `ativo`, `cargo`, `relacao`, `trabalho`. A tela Catálogos lista as famílias visíveis (SPEC 005/024). |
| Ligação versão ↔ catálogo | Padrão já usado pelos tipos de trabalho (SPEC 012): tabela `version_work_type` congelada com a versão (trigger de guarda), auditada (`50_auditoria`) e com grants e RLS (`60_acesso`). |

O que o pedido exige e hoje não existe: um nome do processo do cliente que não é nenhum dos 10 estados nem o nome da etapa. Exemplo: "Aguardando EHS" durante a Aprovação, "Bloqueio executado" depois da Desabilitação.

## 3. Objetivo

1. Um catálogo genérico de Status da PT, editável por cliente (unidade).
2. Associar status às etapas de cada versão de modelo, inclusive criando um status novo sem sair do Fluxo.
3. Mostrar o status de negócio onde a pessoa acompanha a PT, sem confundi-lo com o estado interno nem com a liberação do trabalho.
4. Nenhuma regra, transição, trava ou cálculo de liberação lê o status de negócio.

## 4. Conceito e regras

### 4.1 O que é um Status da PT

Item do catálogo com:

- **Nome**: 1 a 80 caracteres, único na unidade, sem diferenciar maiúsculas.
- **Cor**: uma de uma paleta fixa de 8 cores categóricas (azul, índigo, violeta, ciano, âmbar, rosa, terracota, cinza). Contraste AA em claro e escuro. **Sem verde nem vermelho**: essas cores são do estado e da liberação (DESIGN.md · tons `st-ok` e `st-stop`), e um rótulo verde poderia ser lido como "pode trabalhar".
- **Ativo / inativo**: um status inativo continua nas versões que já o usam, mas não pode ser escolhido de novo.

Nomes recusados, sem diferenciar maiúsculas nem acentos, para não imitar o sistema: os 10 nomes de estado interno, "Trabalho liberado", "Trabalho não liberado", "Liberado" e "Não liberado". A recusa vem com a mensagem "Esse nome é de um estado do sistema; use um nome do seu processo".

### 4.2 Associação às etapas

Em cada etapa de uma versão de modelo, duas listas opcionais:

- **Ao chegar nesta etapa**: valem enquanto a etapa é a atual.
- **Ao concluir esta etapa**: valem depois que a etapa foi concluída, até a próxima etapa que tenha status próprio.

Cada lista aceita de 0 a 3 status, sem repetir o mesmo status. Valem para qualquer etapa: âncora ou livre, com qualquer nome. Nada depende de `kind`, de nome de etapa ou de status específico.

A associação **congela com a versão**, como o escopo e os tipos de trabalho: só se edita com a versão em rascunho; numa versão ativa ou arquivada vira texto.

### 4.3 Cálculo do status de negócio (`core/businessStatus.ts`, função pura)

A entrada é a trilha da PT (a mesma da `StageRail`) e as associações da versão da PT:

1. Se existe etapa **atual** e ela tem status "ao chegar", valem esses.
2. Senão, valem os status "ao concluir" da **última etapa concluída** que tenha algum.
3. Senão, não há status de negócio (mostra-se "—").

Casos especiais, sempre pela mesma regra e sem caso fixo por estado:

- **Rascunho e Devolvida**: a etapa atual é a primeira (Solicitação), então valem os "ao chegar" dela.
- **Encerrada**: não há etapa atual, então valem os "ao concluir" da última etapa concluída.
- **Cancelada e Expirada**: o resultado vem marcado como **último** e aparece em cinza, com o prefixo "Último status:". O estado interno continua sendo o destaque.
- **Suspensa (parada)**: o status de negócio continua o mesmo. A faixa vermelha "Trabalho parado" e o bloco de estado dizem o que importa.
- **Sem servidor**: o status de negócio não é mostrado. Assim como o estado, ele não pode parecer confirmado.

O status é **derivado na leitura**: nada é gravado na PT, então não há como ele divergir do estado nem ser usado por uma regra. Uma nova versão do modelo não muda o status de PTs já abertas, porque cada PT usa as associações da sua própria versão.

### 4.4 Como aparece

| Lugar | O que mostra |
|---|---|
| Página da PT | Novo dado **Status** na grade de dados (SPEC 023), em primeiro lugar, como chips. O bloco `EstadoAutorizacao` não muda e continua o único lugar do estado. |
| Solicitações de PT | Coluna **Status** a partir de `lg` (abaixo disso, sob o nome da PT) e filtro "Status" (múltipla escolha, com "Sem status"). A coluna "Estado" continua. |
| Dashboard / Minha área | Chips de status no cartão da PT, abaixo do título, menores que o selo de estado |
| Ficha impressa | Linha "Status" no quadro de identificação. Na impressão em branco, vazia. |
| Gestão de Ativos (PT aberta no equipamento) | Não muda: lá o que importa é a trava e o estado |

**Chip de status**: contorno de 1 px na cor, ponto de 8 px na cor, texto em `foreground` 13/500 e cantos de 6 px. Nunca é preenchido, para ficar visualmente distinto do selo de estado (`StateTag`, preenchido). Leitores de tela ouvem "Status do processo: Aguardando EHS".

## 5. Escopo

**Dentro**

1. **Banco**
   - `ptw.type_family` ganha `status`.
   - `ptw.type_def` ganha `color` (texto da paleta, obrigatório só para a família `status`).
   - Tabela `ptw.stage_status (unit_id, version_id, stage_id, type_id, type_fam = 'status', moment ptw.status_moment ['chegada','conclusao'], position)`: chave (unit_id, stage_id, type_id, moment), máximo 3 por etapa e momento, trigger de guarda de versão em uso igual ao de `version_work_type`, auditoria em `50_auditoria` ("modelo.versao.status.incluido/alterado/removido"), grants e RLS em `60_acesso`.
   - Recusa dos nomes reservados na família `status` (check com função imutável).
2. **API**: OpenAPI e rotas.
   - `TypeFamily` + `status`; `TypeDef.color`; `Stage.statuses: { typeId, moment }[]`.
   - Criar um status pela rota de tipos é permitido com a permissão **Gestão de cadastros** ou **Modelos** (só para a família `status`; as outras famílias continuam exigindo Gestão de cadastros).
   - Importação e exportação de pacote de modelo (`templatePackage`, pacote `ptw-pacote`) levam os status por nome e cor. Na importação, um nome que já existe é reaproveitado; um novo é criado.
3. **App**
   - Catálogos › Tipos › **Status da PT** (`#catalogos/status-pt`): lista, busca, ativos e inativos, uso ("3 etapas · 2 modelos"), nome editável, seletor de cor, ativar/desativar e remover só sem uso.
   - Fluxo do modelo: em cada etapa, uma terceira área **Status** (ícone de etiqueta), ao lado de Preencher e Assinar, com as duas listas (seleção múltipla do catálogo) e "+ Novo status", que abre um diálogo de nome + cor, cria no catálogo e já associa. Somente leitura numa versão em uso.
   - Testar (prévia do modelo): mostra o status calculado conforme as etapas são assinadas.
   - `core/businessStatus.ts`, chip `BusinessStatus` e uso nos 4 lugares da §4.4.
   - Modo demonstração: catálogo de exemplo e associações nos modelos Demo 1–3.
4. **Documentação**: DESIGN.md (catálogo, chip, regra de prioridade estado × status), AGENTS.md, `db/MODELO.md` e nota de versão com o script do Supabase.

**Fora**

- Mudar estados internos, transições, liberação, travas, prazos ou notificações.
- Status ligado a resposta de formulário ("se X = Sim, status Y"). Fica para depois, se pedido; a estrutura com `moment` permite crescer.
- Status escolhido à mão pela pessoa na PT.
- Relatórios e exportação de PTs por status, além do filtro da lista.
- Ícone por status (só cor e nome nesta versão).

## 6. Garantias de não interferência

1. Nenhuma tabela de PT (`permit`, `signature`, `permit_event`…) ganha coluna de status.
2. `core/permitState.ts`, `workRelease`, `planSign`, `canStop` e as funções do banco que mudam estado **não importam nem consultam** `stage_status`. Um teste de arquitetura confere a ausência de import de `businessStatus` nesses módulos e um teste SQL confere que nenhuma função de estado lê `stage_status`.
3. Excluir todos os status do catálogo e das versões não muda nenhum teste de fluxo existente (rodar a suíte inteira com o catálogo vazio).
4. A ativação de uma versão **não exige** status: uma versão sem status funciona como hoje.

## 7. Critérios de aceite (do pedido → como se cumpre)

| Pedido | Atendido por |
|---|---|
| Catálogo para cadastrar e gerenciar Status da PT | Catálogos › Tipos › Status da PT (§5.3) |
| Personalizar nomenclaturas | Nome e cor livres por unidade, editáveis, com ativar/desativar (§4.1) |
| Associar status às etapas dos modelos | Área Status no cartão da etapa, ao chegar e ao concluir (§4.2) |
| Adicionar status durante a configuração | "+ Novo status" no Fluxo, com permissão Modelos (§5.2) |
| Catálogo na seção "Tipo" | Grupo **Tipos** de Catálogos, depois de Cargos |
| Não interferir nos estados internos | Derivado na leitura, nada gravado na PT, testes de arquitetura (§4.3, §6) |
| Genérico para clientes e processos | Sem status de sistema, sem dependência de `kind` ou de nome, catálogo por unidade, pacote leva por nome (§4.2, §5.2) |

## 8. Casos de teste

**Núcleo (`businessStatus.test.ts`)**

1. Etapa atual com "ao chegar" → mostra esses status.
2. Etapa atual sem status → "ao concluir" da última concluída.
3. Nenhum status em lugar nenhum → "—".
4. Encerrada → "ao concluir" da última etapa.
5. Cancelada → resultado marcado como último.
6. Etapa pulada (devolução) não conta como concluída.
7. Mais de um status no mesmo momento → todos, na ordem configurada.
8. Mesma PT com versão nova do modelo → continua lendo a sua versão.
9. Sem servidor → nada.

**Banco (`db/tests`)**

1. Status com nome reservado → recusado.
2. `color` fora da paleta ou em outra família → recusado.
3. Mais de 3 status por etapa e momento → recusado.
4. Associação em versão ativa → recusada pela guarda.
5. Remover um status em uso → recusado; desativar → aceito.
6. Status de outra unidade → recusado (FK composta).
7. Eventos de auditoria gerados para a associação.

**API**

1. Criar status com permissão Modelos → 201; criar tipo de local com Modelos → 403.
2. `Stage.statuses` vai e volta no GET/PUT da versão.
3. O pacote exporta e importa os status, reaproveitando os que já existem.

**App**

1. Catálogos lista "Status da PT" em Tipos.
2. "+ Novo status" no Fluxo cria e associa.
3. Versão em uso mostra os status como texto.
4. O chip nunca aparece verde ou vermelho.
5. O filtro de Solicitações filtra por status, inclusive "Sem status".
6. Leitor de tela anuncia "Status do processo".

**Não interferência**: suíte completa de app (506) e API (264) passando com e sem status configurados.

## 9. Impacto e riscos

| Risco | Mitigação |
|---|---|
| Confundir status de negócio com estado ou liberação | Paleta sem verde/vermelho, chip só em contorno, nomes do sistema recusados, bloco de estado inalterado e sempre acima |
| `ALTER TYPE … ADD VALUE` não pode ser usado na mesma transação em que é criado | O script do Supabase faz a adição do valor numa etapa separada, antes do resto, e pode ser rodado de novo |
| Lista de Solicitações com muitas PTs | O status é calculado no app com os dados que a lista já carrega (versão + trilha); sem consulta extra por PT |
| Pacotes antigos sem status | Importam sem status, como hoje |

## 10. Plano de execução

1. Banco: enum, coluna, tabela, guarda, auditoria, grants/RLS e testes SQL. Script `deploy/releases/AAAA-MM-DD-status-da-pt.sql` testado contra o banco atual e rodável de novo.
2. API: OpenAPI, `gen:api`, rotas de tipos (permissão), rotas de versão (`statuses`), `templatePackage` (+ `sync-shared`) e testes.
3. App: `core/businessStatus.ts` + testes, catálogo, Fluxo e "+ Novo status", chip e os 4 lugares de exibição, demonstração.
4. DESIGN.md, AGENTS.md, MODELO.md, nota de versão, capturas em desktop, tablet e celular.

Estimativa: banco + API em 1 dia; app em 1,5 dia; verificação e documentação em 0,5 dia.

## 11. Pontos para você decidir (com a recomendação)

| # | Pergunta | Recomendação | Alternativas |
|---|---|---|---|
| 1 | Momentos por etapa | **A**: dois, "ao chegar" e "ao concluir" | B: só um status por etapa, enquanto ela é a atual (mais simples, mas não expressa "Bloqueio executado" depois da etapa) |
| 2 | Quantos status por etapa e momento | **A**: até 3 | B: só 1 |
| 3 | Quem cria status no Fluxo | **A**: quem edita modelos (permissão Modelos), só a família Status | B: só Gestão de cadastros (o Fluxo só escolhe os já existentes) |
| 4 | Cores | **A**: paleta fixa de 8, sem verde nem vermelho | B: incluir verde e vermelho (risco de leitura como liberação) · C: cor livre (#RRGGBB) |
| 5 | Onde aparece na página da PT | **A**: dado "Status" na grade de dados | B: linha logo abaixo do bloco de estado (mais visível, mas disputa com o estado) |
| 6 | Cancelada/Expirada | **A**: "Último status: X" em cinza | B: não mostrar status |
| 7 | Nomes reservados | **A**: recusar os nomes do sistema | B: só avisar |
| 8 | Catálogo inicial | **A**: vazio para clientes (genérico); exemplos só na demonstração | B: criar sugestões ("Aguardando aprovação", "Em execução"…) para todos |

Responda "faça o recomendado" para executar com as opções **A**, ou indique as que mudam.

## 12. Resultado da execução (01/12/2026)

Decisões: todas as **A** da §11.

**Banco**

- `type_family` ganhou `status`; novo enum `status_moment`.
- `type_def.color` vem da paleta, sempre e só na família `status`; a guarda `type_def_status_guard` recusa nomes reservados.
- Tabela `stage_status`: até 3 por etapa e momento, guarda de versão em uso, auditoria `modelo.etapa.status.*`, RLS e grants.
- `db/tests/invariants.sql` ganhou 15 verificações, entre elas "nenhuma função do banco lê stage_status"; são 714 no total.
- Script `deploy/releases/2026-12-01-status-da-pt.sql`, em duas etapas. Testado sobre o esquema em uso: o resultado fica idêntico a um banco novo, e o script pode ser rodado duas vezes.

**API**

- Contrato: `TypeFamily` + `status`, `StatusColor`, `TypeDef.color`, `Stage.statuses`, `PermitBoardRow.statusIds` e o parâmetro `statusId` (com `sem`) em `GET /permits`.
- O Quadro calcula o status só para as PTs da página, com `permit_current_stage`.
- Criar status aceita a permissão Modelos.
- O pacote leva os status na exportação e cria os que faltam na importação.
- `test/statusPt.test.ts`: 5 testes. A suíte toda passou com o banco: 269 testes.

**App**

- `core/businessStatus.ts` concentra o cálculo, a paleta, os nomes reservados e a validação.
- Catálogo "Status da PT" em Tipos, com seletor de cor.
- Área "Status da PT" no Fluxo, com "Novo status…" ali mesmo; texto no Fluxo somente leitura.
- Chips na PT (linha inteira da grade de dados), em Solicitações (coluna e filtro), em Minha área, na ficha impressa e no Testar.
- Modo demonstração: 11 status de exemplo ligados aos modelos da celulose.
- `businessStatus.test.ts`: 16 testes, incluindo a não interferência e o pacote. Resultado: tsc e eslint limpos, 53 arquivos e 522 testes, build ok.

**Diferenças em relação ao texto da spec**

- O filtro de Solicitações é de **um status por vez** (o componente de lista tem um seletor só), com "Todos" e "Sem status".
- Na lista do servidor, uma etapa pulada na devolução da área conta como anterior. Na página da PT, que usa a trilha completa do app, ela não conta. Isso só afeta PT expirada ou suspensa sem Retomada.

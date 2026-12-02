# SPEC 030: Etapas livres depois da Emissão

| | |
|---|---|
| Status | **Executada (02/12/2026)** |
| Autor | Claude (Cowork), a partir do pedido de Hugo Silva (02/12/2026) |
| Data | 02/12/2026 |
| Onde aparece | Modelos › Fluxo (`FlowEditor`), importação de pacote `ptw.modelo/1`, textos de estado da PT, skill `ptw-modelo-de-formulario` |
| Banco | **Sem mudança** (sem script no Supabase) |

## 1. Problema

O processo da planta precisa de seis etapas depois da Emissão: **Preparação, Isolamento, Execução, Teste, Liberação e Religamento**. Elas precisam ser opcionais por PT.

Hoje o produto só aceita etapas livres (sem tipo) **antes** da Emissão. Daí em diante, o Fluxo é sempre fixo: Emissão → Aceite no campo → Entrega → Aceite da área. A trava existe em dois lugares:

- **Editor do Fluxo:** o "+" (nova etapa) só aparece até a primeira etapa obrigatória travada (`insertLimit` em `FlowEditor.tsx`).
- **Importação de pacote:** recusa "Etapa livre depois da Emissão" (`templatePackage/import.ts`) e, ao montar o modelo, joga as quatro etapas obrigatórias para o fim (`...TAIL.map(...)`).

As etapas obrigatórias continuam como estão (decisão de 02/12/2026): mesmas cinco, sem remover nem mover.

## 2. Por que dá para liberar sem mexer no banco

O motor da PT já é por **posição**, no banco e no app:

- **Etapa atual:** é a primeira etapa, pela posição, que ainda tem assinatura obrigatória pendente (`ptw.permit_current_stage`, `ptw.pending_slot` e `railOf` no app). Só ela aceita assinatura (PTW20).
- **Estado:** muda só quando uma etapa **com tipo** é concluída (`ptw.permit_state_after_sign` no banco e a função equivalente em `core/signing.ts`: emissao → Emitida, aceite_campo → Ativa, entrega → Entregue, aceite_area → Encerrada). Uma etapa livre não tem tipo, então não muda o estado. Ela só faz a PT esperar a assinatura dela antes de seguir.
- **Devolução da área:** com a PT Expirada, ou Suspensa sem retomada, a etapa atual pula para a Entrega. Com a PT Entregue, pula para o Aceite da área. O que ficou antes sem assinar vira "pulada" no trilho.

O banco não tem regra de ordem entre etapas livres e obrigatórias: hoje quem garante a ordem é o app e a importação.

## 3. Decisões (02/12/2026)

### 3.1 Onde cada etapa entra

```
Solicitação → [livres] → Emissão → Preparação → Isolamento → Aceite no campo
            → Execução → Teste → Liberação → Religamento → Entrega → Aceite da área
```

| Espaço | Estado da PT enquanto a etapa está em curso | Situação |
|---|---|---|
| Antes da Emissão | Em análise | Já existe |
| **Entre Emissão e Aceite no campo** (Preparação, Isolamento) | **Emitida**, trabalho não liberado | **Liberado nesta spec** |
| **Entre Aceite no campo e Entrega** (Execução, Teste, Liberação, Religamento) | **Ativa**, trabalho liberado | **Liberado nesta spec** |
| Entre Entrega e Aceite da área | Entregue | **Continua proibido.** Com a PT Entregue o motor pula direto para o Aceite da área, então a etapa nunca seria pedida. A regra das respostas do formulário (gatilho `permit_answer_guard`) também teria que mudar. |
| Depois do Aceite da área | Encerrada | Continua proibido |

### 3.2 Módulo elétrico: a trava de segurança fica

Nos modelos com o módulo elétrico, as regras de onde os campos ficam não mudam (`electricalActivationProblem` no app e `electrical_template_guard` no banco):

- os campos de **isolamento** ficam **antes** da Emissão;
- os de **reenergização** ficam no **Aceite da área**.

As etapas livres "Isolamento" e "Religamento" servem para assinaturas e registros a mais, como a confirmação de quem isolou ou religou, fotos e observações. Elas **não** recebem os campos que o módulo elétrico controla. Se alguém tentar colocar esses campos nelas, a validação recusa, como faz hoje.

A assinatura dessas etapas não registra o isolamento nem a reenergização oficiais do módulo elétrico. Isso fica dito no ⓘ do editor (3.4).

### 3.3 "Opcional" por PT: usa o que já existe

Uma etapa livre conta como feita quando nenhuma assinatura dela é pedida naquela PT. O jeito de deixá-la opcional por PT é a regra que já existe, **"Obrigatória só quando"**:

1. No formulário, antes das etapas, fica um item de marcação, por exemplo "Etapas desta PT", com as opções Preparação, Isolamento, Execução, Teste, Liberação e Religamento. Pode ficar na Solicitação ou na Emissão.
2. Em cada etapa nova, a assinatura fica "Obrigatória só quando" a opção dela estiver marcada.
3. Se a opção não for marcada, a etapa não é pedida e a PT segue direto.

**Cuidado que vai na spec e no ⓘ:** uma assinatura com "Obrigatória" desligado nunca chega a ser pedida. Se todas as assinaturas de uma etapa estiverem assim, a PT passa por ela sem parar, e ninguém consegue assinar depois, porque só a etapa atual aceita assinatura. Isso já é assim hoje. Para "pode assinar, mas não é obrigado", o caminho é a condição do item 2.

### 3.4 Efeitos que precisam ficar claros

- **Entrega espera as etapas da fase Ativa.** Com Execução, Teste, Liberação e Religamento pedidos, a Entrega só é liberada depois deles. Se o trabalho precisar ser abandonado, o caminho de sempre continua valendo: Parar sem retomada, ou janela vencida, leva direto à Entrega, e o que faltava fica "pulado" no trilho.
- **Janela de trabalho.** Depois que a janela acaba, só a Entrega aceita assinatura (PTW23). As etapas da fase Ativa precisam ser assinadas dentro da janela.
- **Revalidação e retomada.** A revalidação anula só as assinaturas do Aceite no campo. As das etapas livres já assinadas continuam valendo, porque registram o que aconteceu antes. Depois do novo aceite, a PT segue para a próxima etapa pendente.
- **Parada registrada.** Ela bloqueia só o Aceite no campo e o Aceite da área (PTW21). Durante a parada, as etapas livres da fase Ativa ainda aceitam assinatura. Isso não muda nesta spec. Se a planta quiser bloquear também, vira outra spec, com mudança no banco.

## 4. O que muda

### 4.1 Editor do Fluxo (`FlowEditor.tsx`)

- **"+":** aparece também entre Emissão e Aceite no campo e entre Aceite no campo e Entrega. Não aparece entre Entrega e Aceite da área nem depois do Aceite da área.
- **Regra em uma função do core**, `canInsertStageAt(stages, i)` em `core/flowRules.ts`, compartilhada com a API pelo sync-shared. Ela diz se cabe uma etapa livre antes da posição `i`: depois da Solicitação e antes da Entrega.
- **Subir e descer:** não mudam. A etapa livre só troca de lugar com outra etapa livre, porque o botão não cruza etapa obrigatória (`move` já ignora destino `locked`). Para mudar uma etapa livre de espaço, remove e cria de novo, como hoje.
- **Faixa de fase no editor:** sobre cada etapa livre do espaço Emissão → Aceite no campo, um texto `type-meta` "Com a PT Emitida". Nas do espaço Aceite no campo → Entrega, "Com a PT Ativa". Assim quem monta o fluxo vê em que estado a PT estará.
- **ⓘ da etapa livre** (`InfoTip`, mesmo padrão da SPEC 027): "Etapa livre: não muda o estado da PT. A PT espera as assinaturas obrigatórias dela antes de seguir. Para ser opcional por PT, use 'Obrigatória só quando'."
- **Comentário do componente:** "The supervisor adds free stages before Emissão" passa a descrever os três espaços.

### 4.2 Validação do modelo (core, app e API)

Uma validação nova no core, `stageOrderProblem(stages)`, usada ao salvar e ativar a versão no app e na API:

- a Solicitação é a primeira etapa;
- as etapas obrigatórias seguem a ordem Emissão, Aceite no campo, Entrega, Aceite da área;
- nenhuma etapa livre fica entre a Entrega e o Aceite da área nem depois do Aceite da área.

Mensagem: "Etapa livre depois da Entrega: o produto só aceita etapas livres antes da Entrega."

### 4.3 Importação de pacote (`templatePackage/import.ts`)

- O erro "Etapa livre depois da Emissão" passa a ser "Etapa livre depois da Entrega", com a mesma regra da 4.2.
- A montagem do modelo respeita a **ordem do pacote**: as livres ficam onde o pacote pôs, e cada etapa obrigatória que faltar é criada logo antes da próxima obrigatória que o pacote tem (ou no fim). Hoje a montagem empurra as quatro obrigatórias para o fim, o que tiraria as etapas livres de onde o pacote as colocou.
- A exportação não muda, porque já sai na ordem do modelo.
- **Skill `ptw-modelo-de-formulario`:** a regra de ordem no SKILL.md passa a ser "Solicitação, livres, Emissão, livres, Aceite no campo, livres, Entrega, Aceite da área". O exemplo das seis etapas entra em `padroes.md`. A entrega vai em `deploy/releases/<data>-etapas-livres-skill/`, para você copiar para `.claude\skills\ptw-modelo-de-formulario\`.

### 4.4 Textos de estado (`core/permitTags.ts`)

- **emitida:** "Assinada pelas etapas de aprovação. Falta o aceite no campo para liberar o trabalho." passa a ser "Emitida. Faltam as etapas até o aceite no campo para liberar o trabalho."
- **ativa:** o texto continua. O cartão "Próxima ação" já mostra a etapa da vez.
- **Botão de ação:** continua o mesmo. Nas etapas livres o verbo é "Assinar"; na Entrega, "Entregar" (`actionVerb`).

### 4.5 O que não muda

- **Banco:** schema, regras de assinatura e de estado, e invariantes. Por isso não há script no Supabase.
- **Pacote:** o formato `ptw.modelo/1` continua o mesmo, e só a regra de ordem fica mais aberta.
- **Status da PT (SPEC 025):** funciona em qualquer etapa. Por exemplo, "Em execução" ao chegar na Execução.

## 5. Critérios de aceite

1. No Fluxo de um rascunho de versão, o "+" aparece antes da Emissão, entre Emissão e Aceite no campo e entre Aceite no campo e Entrega. Não aparece entre Entrega e Aceite da área nem depois dele.
2. Dá para montar o fluxo da seção 3.1 e ativar a versão. Uma versão com etapa livre entre Entrega e Aceite da área é recusada no app e na API, com a mensagem da 4.2.
3. **PT com as seis etapas pedidas:** Emissão → PT **Emitida** → Preparação → Isolamento → Aceite no campo → PT **Ativa** → Execução → Teste → Liberação → Religamento → Entrega → PT **Entregue** → Aceite da área → PT **Encerrada**. O trilho e o cartão "Próxima ação" mostram cada etapa na vez dela.
4. **PT sem nenhuma opção marcada no item "Etapas desta PT":** Emissão → Aceite no campo → Entrega → Aceite da área, como hoje.
5. **Janela vencida durante a Execução:** a PT fica Expirada, a próxima etapa é a Entrega, e Execução, Teste, Liberação e Religamento aparecem "puladas".
6. **Módulo elétrico:** colocar o campo de isolamento na etapa livre "Isolamento", depois da Emissão, é recusado com "Isolamento deve preceder Emissão; reenergização pertence ao Aceite da área".
7. A importação de um pacote com etapas livres nos espaços permitidos mantém a ordem do pacote. Um pacote com etapa livre depois da Entrega é recusado.
8. O selo "Obrigatória", o ⓘ das obrigatórias e o renomear da SPEC 027 continuam iguais.

## 6. Testes

- **Core:** `canInsertStageAt` e `stageOrderProblem` (espaços permitidos e proibidos); `railOf` e o próximo estado (`core/signing.ts`) com as etapas livres nas fases Emitida e Ativa, com condição marcada e desmarcada, e na devolução por janela vencida.
- **Importação:** ordem preservada, etapa obrigatória faltante criada no lugar certo, recusa depois da Entrega.
- **API, com banco:** o ciclo completo do critério 3, por assinaturas reais, e o critério 5. Esses testes mostram que o banco já faz isso sem mudança.
- **Banco:** os invariantes rodam sem mudança (714).
- **Visual, no modo demo:** o editor do Fluxo com os três espaços em 1440, 768 e 390, e uma PT de exemplo do modelo da celulose na fase Ativa com "Execução" como etapa atual.

## 7. Documentação

- **DESIGN.md**, em "Construção do Fluxo": os três espaços do "+", a faixa "Com a PT Emitida/Ativa" e o ⓘ da etapa livre.
- **AGENTS.md:** uma linha dizendo que etapas livres valem antes da Entrega, que o estado muda só pelo tipo da etapa e que a etapa atual é a primeira pendente pela posição.
- **Release note:** `deploy/releases/<data>-etapas-livres-depois-da-emissao.md`, sem `.sql`.

## 8. Riscos

| Risco | Tratamento |
|---|---|
| A Entrega fica presa atrás de etapas da fase Ativa | É o comportamento pedido. A saída de emergência (Parar sem retomada, janela vencida) já pula para a Entrega. Isso fica no ⓘ e na release note. |
| Confundir a etapa livre "Isolamento" ou "Religamento" com o registro oficial do módulo elétrico | O ⓘ explica a diferença, e a validação continua recusando os campos elétricos fora do lugar. |
| Etapa só com assinaturas não obrigatórias passa sem ninguém conseguir assinar | Já é assim hoje. A spec documenta o padrão "Obrigatória só quando" (3.3). |
| Pacotes antigos | Continuam válidos: a regra nova aceita tudo o que a antiga aceitava. |

## 9. Resultados

Executada em 02/12/2026, sem mudança no banco.

- **Core** (`core/flowRules.ts`, espelhado na API pelo sync-shared):
  - `canInsertStageAt`, `gapPhase` e `stagePhase` dizem onde cabe uma etapa livre e em que estado a PT fica enquanto ela é a etapa da vez;
  - `stageOrderProblem` confere a ordem das etapas.
- **Ativação:** `activationDenied` (app) e `activateVersion` (API) recusam etapa livre depois da Entrega com PTW15. A conferência acontece na ativação, não ao salvar: um rascunho fora de ordem só não ativa, como as outras pendências de ativação. O editor nem oferece o "+" nesses lugares.
- **Editor do Fluxo:**
  - o "+" aparece nos três espaços;
  - ao lado do nome da etapa livre aparece "Com a PT em análise", "Com a PT Emitida" ou "Com a PT Ativa", com um ⓘ (`FreeStage`, em `MandatoryStage.tsx`). O texto também aparece no espaço antes da Emissão, por coerência;
  - o mesmo texto aparece no Fluxo somente leitura;
  - com mais de 6 etapas, o trilho mantém a largura mínima de cada bloco e rola de lado também no desktop. Antes, os blocos encolhiam até "Solic…".
- **Importação:**
  - aceita etapas livres antes da Entrega e mantém a ordem do pacote;
  - uma etapa obrigatória que falta no pacote é criada logo antes da próxima obrigatória que o pacote tem, com a pendência "etapa ausente" de sempre;
  - etapa livre depois da Entrega é erro.
- **Texto da Emitida:** "Emitida. Faltam as etapas até o aceite no campo para liberar o trabalho."
- **Skill `ptw-modelo-de-formulario`:** regra de ordem no SKILL.md e o padrão § 8 em `padroes.md`. A entrega fica em `deploy/releases/2026-12-02-etapas-livres-skill/`, porque não é possível gravar em `.claude/` daqui.
- **Testes:**
  - app: 55 arquivos, 536 testes, entre eles `core/flowRules.test.ts` (espaços, ordem, ativação, trilho e estado com as seis etapas, opcional por condição, janela vencida) e a importação em `templatePackage.test.ts`;
  - API, com banco: 272 testes, entre eles `test/freeStages.test.ts` (ciclo completo pela API, PTW20 fora da vez, parada sem retomada pulando para a Entrega, ativação com PTW15);
  - `tsc` e `eslint` limpos; build ok; sync-shared com 43 arquivos iguais.
- **Visual, no modo demo:** em 1440, 820 e 390, com as seis etapas montadas no editor e o ⓘ aberto.

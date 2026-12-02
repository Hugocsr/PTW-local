# SPEC 027: Etapas obrigatórias do Fluxo: renomear, selo "Obrigatória" e explicação

| | |
|---|---|
| Status | **Executada (02/12/2026)** (escopo reduzido a pedido de Hugo Silva) |
| Autor | Claude (Cowork) |
| Data | 02/12/2026 |
| Onde aparece | Modelos › versão › **Fluxo**: editor (`FlowEditor`) e leitura (`FlowReadOnly`); textos em `core/i18n/registry-flow.ts`; `DESIGN.md` |

## 1. Resposta curta

As cinco etapas do ciclo da PT continuam obrigatórias, sem poder ser removidas nem movidas. Elas são onde o estado da PT muda: Emitida, Ativa ("Trabalho liberado"), Entregue e Encerrada. Esta spec muda só três coisas:

1. **Renomear:** o nome de **todas** as etapas obrigatórias passa a ser editável, como o das etapas livres. Hoje só a Solicitação pode ser renomeada.
2. **Selo:** "Fixa" vira **"Obrigatória"**, no padrão de selo do Design System.
3. **Explicação:** ao lado do selo entra o ícone **ⓘ**. Ao passar o mouse, focar com o teclado ou tocar, ele mostra em uma ou duas frases **por que** a etapa é necessária e o que pode mudar nela.

Nada muda no banco, na API, nas regras da PT ou no formato do pacote. O banco já aceita o nome livre: as regras olham o tipo da etapa (`kind`), nunca o nome.

## 2. Como funciona hoje (conferido)

| Item | Hoje |
|---|---|
| Etapas obrigatórias | Solicitação (`kind: solicitacao`), Emissão, Aceite no campo, Entrega e Aceite da área. As quatro últimas têm `locked: true` (`defaultStages`). |
| Nome | Solicitação: editável (`InlineName`). As outras quatro: texto puro (`h3`), não editável. |
| Sinal na tela | Cadeado + "Fixa" (`type-meta`) com um balão (`Tooltip`, só mouse e teclado; não abre no toque): "Etapa do esqueleto. Não pode ser removida nem movida." ou "Primeira etapa do esqueleto…". |
| Fluxo somente leitura | Cadeado + "Fixa", sem explicação |
| Banco | `stage.name` livre (1 a 80 caracteres); `kind` é a âncora; o `stage_guard` só trava a versão em uso. Nenhuma regra lê o nome. |
| Pacote `ptw.modelo/1` | Exporta `nome` e `tipo`. A importação guarda o nome do pacote e o `tipo` define a âncora. |

## 3. Proposta

### 3.1 Renomear as etapas obrigatórias

- As quatro etapas com `locked` passam a usar o mesmo campo embutido das livres (`InlineName`): sublinhado tracejado em repouso, lápis ao passar o mouse, salva ao sair do campo. Tem `notEmpty`, até 80 caracteres e `aria-label` "Nome da etapa N".
- Continua igual:
  - **Remover e mover:** as obrigatórias não têm subir, descer nem remover;
  - **Assinaturas protegidas:** continuam com o cadeado delas;
  - **Inserção de etapas livres:** só antes da Emissão;
  - **Separações travadas:** Emissão ≠ Aceite no campo e Entrega ≠ Aceite da área.
- **Efeito nas telas da PT:** o nome novo aparece onde o nome da etapa já aparece hoje (trilho, "Próxima: …", Minha área, ficha impressa, Testar). Os **estados** ("Emitida", "Ativa", "Entregue", "Encerrada") não mudam, porque são do sistema.
- **Versão em uso:** como qualquer edição, o nome só muda em rascunho (Nova versão).
- **Modelos existentes e novos:** nenhum nome é trocado automaticamente.

### 3.2 Selo "Obrigatória"

- Componente: `Badge` `variant="outline"` (DESIGN.md · SGI Forces: pílula `rounded-full`, 12/600, borda `border-strong`, texto `secondary-foreground`), com `LockIcon` de 12 px à esquerda e a palavra **"Obrigatória"**.
- O tom é neutro, sem cor de estado: o selo descreve o modelo, não o estado de uma PT. Respeita "Marca e estado são independentes" e "Nunca só cor" (ícone + palavra).
- Posição: na linha do título da etapa, depois do nome, no lugar do "Fixa". No celular, quebra para baixo do nome junto com o ⓘ (`flex-wrap`).
- Vale para as **cinco** obrigatórias, inclusive a Solicitação. O Fluxo somente leitura usa o mesmo selo.

### 3.3 Ícone ⓘ com a explicação

- **Componente:** o `InfoTip` que já existe em Catálogos (DESIGN.md, SPEC 006):
  - botão fantasma com `InfoIcon`, 44 px no celular e 32 px a partir de `md`, `text-muted-foreground`;
  - abre ao passar o mouse, ao receber foco do teclado e ao **tocar**;
  - Esc ou toque fora fecha;
  - painel de 18rem, `role="tooltip"`.

  Hoje ele mora em `components/registry/Catalogs/shared.tsx`. Passa para `components/shell/InfoTip.tsx`, e Catálogos e Fluxo importam de lá (sem mudar o comportamento). O balão atual (`Tooltip`) do "Fixa" sai, porque não abria no toque.
- **`aria-label`:** "Por que a etapa {nome} é obrigatória".
- **Conteúdo do painel:**
  - uma linha `type-label` com o **papel** da etapa: "Etapa de emissão", "Etapa de aceite no campo"… Assim, quem renomeou continua sabendo o que ela é;
  - uma ou duas frases em `type-body` com o porquê;
  - a última linha em `type-meta`: "Pode renomear e escolher quem assina; não pode remover nem mover."

| `kind` | Linha do papel | Por que é necessária |
|---|---|---|
| `solicitacao` | Etapa de solicitação | Toda PT começa aqui: quem pede preenche os dados do serviço e envia para análise. |
| `emissao` | Etapa de emissão | É aqui que a PT é autorizada: quem emite confere riscos, controles e a janela de trabalho. Sem emissão, ninguém autoriza o trabalho. |
| `aceite_campo` | Etapa de aceite no campo | O trabalho só é liberado depois deste aceite, feito no local e dentro da janela por quem vai executar. |
| `entrega` | Etapa de entrega | Quem executou devolve a área. Também recebe a PT que expirou ou foi parada: a área é sempre devolvida. |
| `aceite_area` | Etapa de aceite da área | A área confirma que recebeu o equipamento em condição segura. Só então a PT é encerrada e o equipamento fica livre para outra PT. |

- Textos em `core/i18n/registry-flow.ts`, em pt e en. As chaves novas são `fe.mandatory`, `fe.whyAria`, `fe.role.<kind>`, `fe.why.<kind>` e `fe.whyCan`. `fe.fixed`, `fe.skeletonStage` e `fe.firstSkeletonStage` deixam de ser usadas na etapa (`fe.fixed` continua nas separações travadas). A palavra "esqueleto" sai da interface.

### 3.4 Desenho (linha do título da etapa)

```
Desktop:  [ Emissão________ ✎ ]  (🔒 Obrigatória)  ⓘ
Celular:  [ Emissão________ ✎ ]
          (🔒 Obrigatória)  ⓘ
```

Painel do ⓘ:

```
ETAPA DE EMISSÃO
É aqui que a PT é autorizada: quem emite confere riscos,
controles e a janela de trabalho. Sem emissão, ninguém
autoriza o trabalho.
Pode renomear e escolher quem assina; não pode remover nem mover.
```

## 4. Fora do escopo

- Tornar opcional ou remover qualquer etapa obrigatória (a análise das regras que dependem delas ficou registrada na primeira versão desta spec).
- Os demais itens do pedido original (Checklist, textos das condições, ícones de duplicar, "+ Etapa", "Aprovação", lixeira). Podem voltar em outra spec.
- Banco, API, contrato e pacote.

## 5. Critérios de aceite

1. Nas cinco etapas obrigatórias, o nome é editável no Fluxo de uma versão em rascunho e fica salvo na versão.
2. As etapas obrigatórias continuam sem subir, descer e remover; as assinaturas protegidas e as separações travadas não mudam.
3. O selo mostra "Obrigatória" com cadeado, no padrão `Badge outline`, no editor e no Fluxo somente leitura.
4. O ⓘ abre com mouse, teclado e toque, fecha com Esc e mostra o papel, o porquê e o que pode mudar, conforme a tabela da §3.3.
5. Uma PT criada com a versão renomeada mostra o nome novo no trilho, em "Próxima" e na ficha impressa, e passa pelos mesmos estados de antes.
6. Nenhum texto "Fixa" (nas etapas) nem "esqueleto" aparece na interface.

## 6. Testes (quando executar)

- **App:** renomear a Emissão num rascunho grava `stages[i].name` sem mudar `kind`, `locked` nem slots; a cópia de versão mantém o nome.
- **App:** uma PT na versão renomeada vai de Em análise para Emitida, como antes.
- **App:** o `InlineName` recusa nome vazio; o limite é de 80 caracteres.
- **App:** a busca nas traduções não acha "esqueleto" nem `fe.skeletonStage` em uso.
- **Pacote:** exportar e importar o modelo renomeado devolve o nome novo com o mesmo `tipo`.
- **Suítes atuais:** app, API e banco sem mudanças nos resultados.
- **Visual:** capturas em 1440, 820 e 390 px (selo e ⓘ na mesma linha no desktop, quebrando no celular) e com o painel aberto por toque, no celular.

## 7. Documentação

- `DESIGN.md`:
  - na "Construção do Fluxo", trocar "Nome fixo (etapa do esqueleto) é texto puro com o cadeado 'Fixa'" por "Etapa obrigatória: nome editável como as demais, selo `Badge outline` 'Obrigatória' com cadeado e ⓘ (`InfoTip`) com o papel, o porquê e o que pode mudar";
  - registrar que o `InfoTip` é componente do shell.
- `AGENTS.md`: uma linha dizendo que o nome da etapa é livre e as regras olham só `kind`.

## 8. Estimativa

Cerca de meio dia (componente, textos pt/en, testes, capturas e documentação). Sem script de banco e sem mudança de API.

## 9. Resultado da execução (02/12/2026)

- **Renomear:** `FlowEditor` usa `InlineName` em todas as etapas. As obrigatórias seguem sem subir, descer e remover.
- **Selo e ⓘ:** `MandatoryStage` (selo `Badge outline` "Obrigatória" com cadeado + `InfoTip`), no editor e no `FlowReadOnly`. No celular, selo e ⓘ descem para baixo do nome.
- **`InfoTip`:** passou para `components/shell/InfoTip.tsx`. Catálogos o reexporta, sem mudar o comportamento.
- **Textos:**
  - pt/en: `fe.mandatory`, `fe.whyAria`, `fe.whyCan`, `fe.role.*`, `fe.why.*`;
  - saíram `fe.skeletonStage` e `fe.firstSkeletonStage`;
  - `fe.sigProtected` virou "Obrigatória nesta etapa: toda PT precisa desta assinatura.";
  - nenhum "esqueleto" na interface.
- **Testes:** `core/mandatoryStages.test.ts` (renomear as cinco mantém tipo, trava, assinaturas e ordem; o pacote leva o nome novo com o mesmo tipo; textos em pt/en, sem "esqueleto"). Resultado: tsc e eslint limpos, 54 arquivos e 525 testes.
- **Visual:** capturas em 1440 e 390 px, com a Emissão renomeada para "Liberação da operação" e o ⓘ aberto por mouse e por toque.
- Sem banco, API ou script do Supabase.

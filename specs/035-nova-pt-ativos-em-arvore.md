# SPEC 035: Nova PT com os ativos do local em árvore

| | |
|---|---|
| Status | **Executada (03/12/2026)** |
| Autor | Claude (Cowork), a pedido de Hugo Silva |
| Data | 03/12/2026 |
| Base | `ptw-sgi` com as SPECs 030 a 034 |
| Banco e API | Sem mudança |

## 1. Problema

Na Nova PT, o campo **Ativos** mostrava uma lista plana com os 25 primeiros ativos do local, já filtrados pelos tipos de ativo que o modelo aceita. No Preview, com o modelo "Inspeção detalhada painéis BT CM4" e o local Showroom, só apareciam dois painéis. Os equipamentos que, em Ativos, ficam aninhados sob o "Painel de Baixa Tensão CM4" não apareciam: disjuntores, interruptor, inversor, multimedidor e relé. A impressão era que filho de outro ativo não podia ser escolhido.

Houve dois motivos:

1. **Tipo não aceito (a causa do sumiço):** o modelo só aceita os tipos de ativo marcados nele (SPEC 017). Os tipos dos filhos não estavam na lista, e a tela os escondia sem dizer por quê. O "Ar Condicionado MGE AIR", que não é filho de ninguém, também sumia pelo mesmo motivo.
2. **Lista plana:** mesmo com o tipo aceito, a hierarquia "é parte de" não aparecia. A pessoa não via o pai e os filhos como na Gestão de Ativos, e a lista parava nos 25 primeiros.

## 2. Decisões

| # | Decisão | Por quê |
|---|---|---|
| D1 | Ativos do local em árvore, com a mesma forma da Gestão de Ativos: o equipamento que "é parte de" outro fica abaixo dele, em qualquer profundidade | Pedido do usuário; a mesma leitura do cadastro em toda a aplicação |
| D2 | Pai e filho podem ser escolhidos, cada um pela sua caixa | A trava de equipamento já considera "é parte de" (`core/equipmentLock`); escolher o filho não exige o pai |
| D3 | A regra de tipos do modelo continua valendo: só tipos aceitos e ativos têm caixa ativa | É uma trava de segurança do modelo (SPEC 017); afrouxar fica para decisão do dono do produto |
| D4 | Um pai de tipo não aceito aparece **desabilitado**, com "tipo não aceito pelo modelo", quando leva a um filho aceito. Folha não aceita sai da lista. | Mantém o caminho visível sem encher a lista do que não pode ser escolhido |
| D5 | Abaixo da árvore, uma linha diz quantos ativos do local não aparecem e quais tipos o modelo aceita | Quem cria a PT entende o sumiço e sabe onde ajustar (tipos aceitos do modelo) |
| D6 | A árvore lê até 1 000 ativos do local (`useLocationAssets`, a mesma leitura da Gestão de Ativos) e a busca filtra no app, mantendo o caminho até o que casa | Fim do corte em 25 sem mudar a API |
| D7 | O pai que está fora do que foi lido, por exemplo em outro local, não aparece; o filho vira raiz | Não inventa pai que não é do local escolhido |

## 3. Implementação

- **`core/assetTree.ts`:** função pura `pickForest(itens, pais, ok, busca)` que monta a floresta: raízes são os ativos cujo pai não está entre os lidos, os filhos vêm de "é parte de", não há laço e a ordem é por nome.
- **`components/work/AssetTreePicker.tsx`** (novo): árvore com seta para abrir e recolher, recuo por nível, caixa por ativo, ícone do tipo e motivo quando desabilitado. Abre sozinha o caminho até os ativos já escolhidos e, durante a busca, tudo o que ficou.
- **`components/work/NewPermitView.tsx`:** troca a lista plana (`useAssetPage`, 25 itens) pela árvore. O QR Code e a lista dos escolhidos ficam como estavam.
- **Acessibilidade:** `role="tree"`/`treeitem`/`group`, `aria-expanded`, `aria-selected` e `aria-describedby` para o motivo; botão de abrir com nome ("Expandir CÓDIGO"); alvos de 44 px no celular.

## 4. Critérios de aceite

1. Num local com pai e filhos de tipos aceitos, a árvore mostra o pai e, ao abrir, os filhos; pai e filho podem ser marcados.
2. Com o pai de tipo não aceito e o filho aceito, o pai aparece desabilitado com o motivo, e o filho pode ser marcado.
3. Folha de tipo não aceito não aparece; a linha de rodapé informa a quantidade e os tipos aceitos.
4. A busca mantém o caminho até o ativo que casa.
5. Sem mudança no banco, na API nem na trava de equipamento.

## 5. Resultados (03/12/2026)

- **Testes:** os testes do app passam (542), incluindo quatro novos em `core/assetTree.test.ts`: filho e neto sob o pai, pai não aceito só como caminho, busca com caminho e pai fora do que foi lido. `tsc`, `eslint` e build passam.
- **Demonstração:** em "Base do digestor e bombas de circulação", o modelo "PT geral" mostra "DG-01 · Digestor contínuo" com as duas bombas de circulação abaixo dele, todas selecionáveis. O mesmo vale com o modelo "Trabalho a quente".
- **Preview, para o modelo "Inspeção detalhada painéis BT CM4":** os disjuntores e demais filhos passam a aparecer quando os tipos deles forem incluídos nos tipos de ativo aceitos do modelo, numa nova versão. Até lá, aparecem contados na linha de rodapé.

## 6. Fora do escopo

- **Filho de ativo aceito escolhível qualquer que seja o tipo:** tornar escolhível o filho de um ativo aceito, mesmo de tipo não aceito, afrouxa a trava por tipo. Fica para decisão.
- **Locais com mais de 1 000 ativos:** a árvore mostra os 1 000 primeiros. A busca por QR Code continua achando qualquer um.

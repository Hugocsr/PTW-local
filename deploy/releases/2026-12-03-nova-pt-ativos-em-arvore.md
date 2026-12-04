# Publicação 03/12/2026 · Nova PT: ativos em árvore (SPEC 035)

- **Mesma árvore da Gestão de Ativos:** na Nova PT, os ativos do local aparecem em árvore. O equipamento que "é parte de" outro fica abaixo dele, em qualquer profundidade, e pode ser escolhido, seja pai ou filho. A busca mantém o caminho até o que casa.
- **Tipos aceitos pelo modelo continuam valendo:** o modelo de PT só aceita os tipos de ativo marcados nele. Um pai de outro tipo aparece desabilitado, com "tipo não aceito pelo modelo", quando leva a um filho aceito.
- **Ativos ocultos explicados:** uma linha abaixo da lista diz quantos ativos do local não aparecem e quais tipos o modelo aceita.
- **Até 1 000 ativos por local:** a lista lê até 1 000 ativos do local, em vez dos 25 primeiros.

Sem mudança no banco nem na API. App: 542 testes aprovados.

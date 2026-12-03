# SPEC 032: Abas da página de versão cortadas no celular

| | |
|---|---|
| Status | **Resolvida pela revisão de UI/UX (SPEC 033, 03/12/2026)**, sem implementação própria |
| Autor | Claude (Cowork), achado na verificação da SPEC 031 |
| Data | 02/12/2026 |
| Onde aparece | Modelos de PT › versão (`ModelDetail`), em telas estreitas (390 a ~640 px) |
| Banco | Sem mudança |

## 1. Problema

No celular, a faixa de abas da versão (Escopo, Fluxo, Importar/exportar, Pré-visualização) abre com o começo cortado: aparece "opo" em vez de "Escopo", e o fim de "Pré-visualização" também some. Não dá para rolar até o pedaço escondido.

## 2. Causa (medida em 390 px)

- **As abas não cabem:** com os nomes novos da SPEC 031, as quatro abas somam **377 px**, e o espaço disponível é de **324 px**.
- **`TabsList`:** é `inline-flex w-full justify-center`. Com `justify-center`, o excesso transborda **para os dois lados** por igual, cerca de 26 px à esquerda e 26 px à direita.
- **Card externo:** desde a SPEC 031, a faixa de abas vai de ponta a ponta do card, que é `overflow-hidden`. As duas sobras ficam cortadas, e não existe rolagem, porque nenhum elemento é `overflow-x-auto`.

Antes da SPEC 031 os nomes eram mais curtos ("Testar", "JSON") e cabiam. Por isso o problema só apareceu agora.

## 3. Outras telas com abas

| Tela | Abas | Situação em 390 px |
|---|---|---|
| Versão do modelo (`ModelDetail`) | 4, nomes longos | **Cortada** |
| PT (`PermitDetailView`) | Formulário, Equipe, Histórico | Cabe |
| Pré-visualização (`TryPanel`) | Interna, `w-full` | Cabe |
| Formulários de cadastro (`forms.tsx`) | 2 a 3 | Cabe |

A correção vale para o componente de abas, para nenhuma tela repetir o problema se ganhar abas, mas só a da versão muda de aparência hoje.

## 4. Proposta (recomendada: A + B)

**A. Faixa de abas rolável (no componente `TabsList`, variante `line`)**

- **Abaixo de `sm`:** a lista passa a `justify-start` com `overflow-x-auto`, sem barra visível (`scrollbar-width: none`) e com `scroll-snap` nas abas. O excesso fica só à direita, onde dá para rolar. Nunca transborda para a esquerda.
- **Aba ativa sempre à vista:** ao abrir a página e ao trocar de aba, a ativa rola para a área visível (`scrollIntoView({ inline: "nearest" })`). Assim, quem chega pela URL `#modelos/<id>/<versão>` com outra aba ativa a vê.
- **Indício de que há mais:** um degradê de 24 px na borda direita (`mask-image`) enquanto houver conteúdo escondido à direita.
- **A partir de `sm`:** nada muda.

**B. Abas mais compactas no celular (só `ModelDetail`)**

- **Espaçamento:** abaixo de `sm`, `px-3` em vez de `px-4` nas abas. Os ícones já somem abaixo de `sm`.
- **Rótulos:** seguem os mesmos da SPEC 031, sem abreviar, porque o nome é o que a pessoa procura.

Com A e B, em 390 px, Escopo, Fluxo e Importar/exportar aparecem inteiros, e Pré-visualização aparece em parte, com o degradê indicando que dá para rolar.

**Alternativa C (não recomendada):** trocar as abas por um `Select` no celular. Esconde as opções e foge do padrão do DS, que usa abas `line` em todas as larguras.

## 5. Critérios de aceite

1. Em 390 px, nenhuma aba fica cortada à esquerda. "Escopo" aparece inteira ao abrir a versão.
2. A faixa rola de lado com o dedo, e a aba ativa nunca fica escondida, inclusive ao abrir a versão direto na aba Pré-visualização pela URL.
3. Enquanto houver aba escondida à direita, aparece o degradê. Ao chegar ao fim da rolagem, ele some.
4. Teclado: setas trocam de aba, e a aba focada rola para a vista (Radix já move o foco; o `scrollIntoView` acompanha).
5. De `sm` para cima, a página de versão, a PT, a Pré-visualização e os cadastros ficam iguais à SPEC 031, em comparação visual a 768 e 1440 px.

## 6. Testes

- **Visual, no modo demo:** versão em 360, 390 e 414 px, ao abrir, depois de rolar e ao abrir pela URL com `test` ativa; PT em 390 px, sem mudança.
- **Unitário:** um teste de componente confere que a lista tem `overflow-x-auto` e `justify-start` abaixo de `sm` (pelas classes) e que, ao trocar a aba, `scrollIntoView` é chamado.

## 7. Documentação

- **DESIGN.md**, em "Abas": "Abaixo de sm a faixa rola de lado, alinhada à esquerda, com a aba ativa sempre à vista e degradê à direita quando há mais. Nunca centralizar uma faixa que pode não caber."
- **Checklist de ajustes:** um item novo na seção B.1.

## 8. Resultados

Não foi preciso executar esta spec: a revisão de UI/UX da branch `revisao-ux-ui` (commit "Página da versão do modelo: abas com scroll interno"), integrada na SPEC 033, resolveu o problema por outro caminho. A faixa de abas e o conteúdo rolam dentro do card. No celular (390 px), a faixa abre em "Escopo", sem corte, e as demais abas são alcançadas rolando. Confirmado no modo demo em 03/12/2026.

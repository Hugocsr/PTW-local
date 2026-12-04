# SPEC 036: Multi-idioma, começando pelo inglês

| | |
|---|---|
| Status | **Proposta (04/12/2026)**: análise feita, nada implementado; aguarda as decisões do §9 |
| Autor | Claude (Cowork), a pedido de Hugo Silva |
| Data | 04/12/2026 |
| Base | `ptw-sgi` com as SPECs 030 a 035. Continua a decisão 1 da SPEC 022 (seletor de idioma escondido até a tradução cobrir tudo). |
| Banco e API | Mudança pequena e aditiva (fase 3): chave de mensagem nos erros; nada muda em dados gravados |

## 1. Resposta curta

O app **já tem a base de idiomas**, e ela foi bem desenhada. Foi trazida pela revisão de UI/UX (SPEC 022):

- **Dicionário por área:** `core/i18n/*.ts`, com 1 421 chaves em pt e as mesmas 1 421 em en (o teste de paridade já existe).
- **Tradução embutida:** `useT()` e `translate()` usam o pt como reserva e funcionam sem rede.
- **Seletor pronto:** o seletor de idioma existe, escondido por `LANGUAGE_SWITCH = false`.

O que falta não é arquitetura nova, é **cobertura**. Os textos que ainda não passam pelo dicionário são:

- **Telas:** cerca de 800 textos fixos em 92 telas. Só 47 dos 165 componentes usam `useT`.
- **Núcleo de regras:** cerca de 790 mensagens em `core/` (regras, importação de modelo, assinaturas), parte delas compartilhada com a API.
- **Servidor:** 181 mensagens de recusa no banco (`raise exception`) e cerca de 40 na API, todas em português.
- **Trilha de auditoria:** o texto de cada evento é gravado em português e entra no hash da cadeia, então não pode ser traduzido no registro.
- **Folha impressa e verificação visual.**

O caminho de menor impacto:

1. **Não trocar a biblioteca** (nada de i18next agora). Manter `core/i18n` e estendê-lo com duas peças pequenas: um **glossário de termos** (§3) e **mensagens com chave e parâmetros** (§4).
2. **Traduzir na exibição, nunca no dado.** O que está gravado continua como está: número da PT, texto da trilha, conteúdo dos modelos e cadastros. O app traduz só a moldura e as mensagens do sistema.
3. **Ir por fases, com o seletor escondido** até a última fase. Cada fase é publicável sozinha e não muda nada para quem usa em português.

## 2. O que já existe e o que falta

| Camada | Hoje | Falta |
|---|---|---|
| Infraestrutura (app) | `core/i18n` com tipos `pt`/`en`, `translate` com `{param}`, `LanguageProvider`, `useT`, `LOCALE`, teste de paridade, seletor atrás de `LANGUAGE_SWITCH` | Glossário (§3), mensagem com chave (§4), formatação de data por idioma (§6) |
| Dicionário | 1 421 chaves nas duas línguas | Uso inconsistente de "permit" e "PTW" no inglês; 13 chaves com o inglês igual ao pt; "PTW" usado como nome do produto em pt (`us.pageMeta`) |
| Telas (`components`, `features`, `App.tsx`) | 47 de 165 componentes com `useT` | ~800 textos fixos em 92 arquivos. Os maiores: Auditoria, Hierarquia, página da PT, editor de formulário, Ativos, Importação, Nova PT |
| Núcleo (`core`, `permit`, `registry`) | Mensagens em pt dentro das regras | ~790 textos em 51 arquivos. Parte vai para a API pelo `sync-shared` |
| Banco | 181 `raise exception` com código `PTWnn` e mensagem em pt | Chave da mensagem e parâmetros (§4) |
| API | Erros `PTAnn` e `PTWnn` com mensagem em pt | Repassar a chave e os parâmetros no corpo do erro |
| Trilha | Texto do evento em pt, dentro do hash | Exibir pela ação e pelos dados do evento (§5) |
| Dados do cliente | Nomes de modelos, itens de formulário, catálogos, locais, ativos | **Não se traduz** (§7) |

## 3. PT em português, PTW em inglês: a abordagem

**O termo.** Em inglês, o nome consagrado é **Permit to Work**, sigla **PTW**. A forma "permission to work" não é a usada na indústria. Nos textos, a convenção é:

- **Siglas e rótulos curtos** (títulos, botões, colunas, selos): "PTW", "New PTW", "PTW templates".
- **Frases:** "permit", como em "The permit is active" ou "This permit has no assets". Repetir a sigla em toda frase deixa o texto pesado, e é assim que os sistemas de PTW em inglês escrevem.

**Como implementar sem espalhar a decisão por 1 400 textos: glossário com marcadores.**

- **Um arquivo de termos:** `core/i18n/glossary.ts`, com uma entrada por idioma para cada termo do domínio:

  | Marcador | pt | en |
  |---|---|---|
  | `{@pt}` | PT | PTW |
  | `{@pts}` | PTs | PTWs |
  | `{@permit}` | PT | permit |
  | `{@permits}` | PTs | permits |
  | `{@ptLong}` | Permissão de Trabalho | Permit to Work |
  | `{@product}` | PermitOne | PermitOne |

- **Textos com marcador:** o dicionário usa o marcador no lugar da sigla, por exemplo `"Nova {@pt}"` / `"New {@pt}"` e `"A {@permit} está ativa"` / `"The {@permit} is active"`. O `translate()` resolve os marcadores depois dos parâmetros.
- **Por que assim:**
  1. A decisão "PTW ou permit" fica num lugar só. Se o cliente preferir "Work Permit", muda uma linha.
  2. O mesmo mecanismo permite, depois, que cada planta troque o termo, por exemplo "PET" ou "APR" (fora do escopo, §10).
  3. Em português nada muda para quem usa: `{@pt}` vira "PT". A concordância ("a PT", "emitida") continua escrita no texto pt, porque o termo é fixo por idioma.
- **Teste de proteção:**
  - nenhum texto en contém "PT" ou "PTs" soltos;
  - nenhum texto pt usa "PTW" como nome do produto (deve ser `{@product}`);
  - nenhum marcador fica sem resolver.

**O que não muda com o idioma:**

- **Número da PT** (`PT-UN01-2026-00001`): é um identificador gravado, impresso e citado em documentos e na trilha. Fica igual nos dois idiomas, como um número de nota fiscal (decisão 2, §9).
- **Códigos de regra `PTWnn`:** já são neutros.
- **Nome do produto:** PermitOne.

## 4. Mensagens com chave e parâmetros (núcleo, API e banco)

Hoje uma recusa chega assim: `{ code: "PTW14", message: "Campo obrigatório sem resposta: Isolamento" }`. Traduzir só pelo código não basta, porque o `PTW14` é usado em 38 lugares com textos diferentes. A mudança é aditiva:

- **Banco:** cada `raise exception` ganha a chave da mensagem e os parâmetros no `hint`, em JSON: `using errcode = 'PTW14', hint = '{"key":"rule.answerMissing","params":{"item":"Isolamento"}}'`. A mensagem em pt continua no `message`, para logs, scripts e o SQL Editor.
- **API:**
  - `dbError.ts` lê o `hint` e devolve `key` e `params` no corpo do erro, ao lado de `message`. O contrato `Error` ganha `key` e `params` opcionais.
  - Os erros `PTAnn` da própria API ganham chave do mesmo jeito.
- **Núcleo compartilhado (`core`):** o `RuleError` ganha `key` e `params` opcionais. As regras passam a devolver chave e parâmetros, sem apagar a mensagem pt de uma vez: arquivo por arquivo, com `sync-shared`.
- **App:**
  - `toastFor` e as telas de erro mostram `t(key, params)` quando há chave.
  - Sem chave, mostram a `message`, como hoje. Uma mensagem esquecida aparece em português, nunca quebra.
- **Parâmetros que são dados do cliente** (nome do item, do ativo, do local) entram como estão, sem tradução.

## 5. Trilha de auditoria

- **O registro não muda.** O `text` gravado fica em pt e continua no hash, e a exportação e o verificador continuam iguais (requisito legal).
- **Exibição:** a tela de Auditoria e o Histórico da PT mostram `t("audit.action.<ação>", dados)` quando a ação tem chave, e o texto gravado quando não tem. Isso cobre as cerca de 120 ações conhecidas.
- **Detalhe do evento:** sempre mostra também o texto original gravado ("Texto registrado"), para não haver dúvida sobre o que foi assinado na cadeia.

## 6. Datas, números e layout

- **Datas:** hoje a exibição é dd/mm. Em inglês, mês e dia trocados (`04/12` lido como 12 de abril) são um risco real numa PT de segurança. Proposta: formato sem ambiguidade nos dois idiomas, com o mês por extenso abreviado ("04 Dec 2026, 14:30" / "04 dez 2026, 14:30"), ou manter dd/mm também em inglês (decisão 5). O fuso continua o da unidade.
- **Números:** `Intl.NumberFormat(LOCALE[lang])`.
- **Layout:** o inglês costuma ser mais curto que o pt, mas rótulos técnicos podem crescer. A conferência visual é feita nas quatro larguras (390, 768, 1024 e 1440 px) com o idioma em inglês.

## 7. O que não se traduz

- **Conteúdo do cliente:** nomes de modelos, etapas, itens e opções de formulário; catálogos (tipos, cargos, Status da PT); locais e ativos; nomes de grupos e perfis. São dados que a planta escreve. Uma planta com equipes de outra língua escreve os próprios modelos nessa língua.
- **Formulário congelado da PT e respostas:** é o que foi assinado.
- **Pacote `ptw.modelo/1`:** continua no idioma em que foi escrito.
- **Dados de demonstração:** ficam em pt na primeira entrega. Uma demonstração em inglês é uma tarefa à parte.

## 8. Plano por fases

Em todas as fases o seletor continua escondido, e quem usa em pt não vê diferença.

| Fase | O quê | Tamanho | Muda banco/API? |
|---|---|---|---|
| 0 | Glossário e marcadores (§3); trocar "PTW" de produto por `{@product}`; uniformizar o inglês (PTW em rótulos, permit em frases); corrigir as 13 chaves en iguais ao pt; formatação de data por idioma; testes de glossário e de "en sem pt" | Pequeno | Não |
| 1 | Telas: levar os ~800 textos fixos para o dicionário, área por área (Operação, depois Configuração, Acesso e Governança), com uma regra de lint contra texto fixo em JSX, ligada pasta a pasta | Grande, mecânico | Não |
| 2 | Núcleo: `RuleError` com `key`/`params`; regras do app e do núcleo compartilhado (~790 textos), arquivo por arquivo, com `sync-shared` | Médio a grande | Não (só a cópia do núcleo) |
| 3 | Servidor: chave no `hint` dos 181 `raise exception`; API repassa `key`/`params`; contrato `Error` | Médio | Sim, aditivo: funções do banco (script de publicação) e OpenAPI |
| 4 | Auditoria por ação (§5); folha impressa; verificação visual; assistente de importação | Médio | Não |
| 5 | Ligar o seletor (`LANGUAGE_SWITCH = true`); idioma padrão por unidade (decisão 3); conferência visual em inglês nas quatro larguras; release | Pequeno | Talvez (decisão 3) |

**Ordem e entrega:** as fases 0 a 2 são só app e podem ir em vários PRs pequenos. A fase 3 tem script de banco, como as outras publicações. Uma fase parada no meio não estraga nada: o que não tem tradução aparece em português.

## 9. Pontos a decidir

1. **Termo em inglês.**
   - (A) "PTW" em siglas e rótulos curtos, "permit" nas frases (recomendado).
   - (B) "PTW" em todo lugar.
   - (C) "Permit" em todo lugar.
   - (D) "Work Permit" / "WP".
2. **Número da PT** (`PT-UN01-2026-00001`).
   - (A) Igual nos dois idiomas, porque é identificador (recomendado).
   - (B) Exibir com "PTW-" no inglês e gravar "PT-". Isso confunde busca, impressão e trilha.
3. **Onde fica o idioma escolhido.**
   - (A) Por navegador, como hoje, com padrão da unidade (`unit.locale`, script aditivo) (recomendado).
   - (B) Só por navegador.
   - (C) Por pessoa, gravado no cadastro: segue a pessoa em qualquer aparelho, mas exige mais mudança.
4. **Idioma da folha impressa.**
   - (A) O padrão da unidade, porque é documento da planta (recomendado).
   - (B) O de quem imprime.
5. **Formato de data em inglês.**
   - (A) Sem ambiguidade, "04 Dec 2026, 14:30", nos dois idiomas (recomendado).
   - (B) dd/mm/aaaa também em inglês.
   - (C) Padrão americano (mm/dd).
6. **Mensagens do servidor.**
   - (A) Chave e parâmetros no `hint` do banco, repassados pela API (recomendado).
   - (B) Só mapear pelo código no app, aceitando mensagens genéricas em inglês para os códigos usados em vários lugares.

## 10. Fora do escopo

- **Outros idiomas** (espanhol etc.): a estrutura comporta, mas cada um é uma tradução à parte. Somar um idioma é mudar o tipo `Lang` e incluir uma coluna nos dicionários.
- **Termo por planta** (por exemplo "PET" ou "APR" no lugar de "PT"): o glossário já prepara; a configuração na tela fica para depois.
- **Tradução de conteúdo do cliente** (modelos multilíngues).
- **Textos de e-mail ou notificações:** não existem hoje.

## 11. Critérios de aceite (da entrega completa)

1. Com o inglês escolhido, nenhuma tela do roteiro de homologação mostra texto do sistema em português. O roteiro é o da SPEC 022 §7.4: login, Dashboard, Nova PT, PT (assinar, Parar, Retomar, Prorrogar, Revalidar), Solicitações, Ativos, Modelos, Catálogos, Acesso, Delegações, Auditoria, Integrações, empresa, servidor fora do ar. Dados do cliente continuam como foram escritos.
2. As recusas do servidor aparecem em inglês, com os nomes do cliente dentro da frase.
3. "PT" não aparece solto em nenhum texto em inglês; os testes de glossário e de paridade passam.
4. Em português, nenhuma tela muda de texto, salvo correções combinadas.
5. A trilha gravada, o hash, a exportação e o verificador continuam idênticos.
6. Datas sem ambiguidade nos dois idiomas, no fuso da unidade.

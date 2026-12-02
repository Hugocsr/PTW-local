# SPEC 028: Leitura de QR Code: mostrar qual ativo foi lido quando ele é recusado

| | |
|---|---|
| Status | **Executada (02/12/2026)** |
| Autor | Claude (Cowork), a partir do retorno de Hugo Silva (captura de 02/12/2026) |
| Data | 02/12/2026 |
| Onde aparece | Nova PT / Editar rascunho › Local e ativos › **Ler QR Code do ativo** (`QrScanDialog`), regras em `core/assetLookup.ts` |

## 1. Problema

Ao ler o QR de um ativo que o modelo não aceita, o painel mostra só uma linha: "O modelo escolhido não aceita ativos do tipo QA-PERF-2311 Ativos.". Isso gera três dúvidas:

1. **A câmera leu mesmo?** Não aparece nada do ativo: nem nome, nem tag, nem local.
2. **Qual equipamento foi lido?** Num painel com várias etiquetas próximas, a pessoa não sabe se a câmera pegou a etiqueta certa.
3. **É um erro?** A captura mostra o texto em preto, sem cor de recusa. A classe usada, `text-st-danger-fg`, **não existe** no Design System (os tons são `ok`, `pending`, `attention`, `stop` e `neutral`), então o aviso sai sem cor. O mesmo vale para o aviso de câmera, que usa `st-warn-*`, também inexistente.

Na leitura aceita, o painel já mostra um cartão com nome, tag, tipo e local para confirmar. Na recusa, essa informação some, justamente quando ela mais ajuda.

## 2. Como funciona hoje (conferido)

| Situação | Hoje (`assetFromScan`) | Ativo identificado? |
|---|---|---|
| QR que não é de ativo | "Este QR Code não é de um ativo." | Não |
| Código sem ativo | "Nenhum ativo com o código X." | Não |
| Já está na PT | "O ativo X já está nesta PT." | Sim (só a tag) |
| Ativo inativo | "O ativo X está inativo." | Sim (só a tag) |
| Tipo fora do modelo | "O modelo escolhido não aceita ativos do tipo T." | **Sim, mas não mostra nada do ativo** |
| Outro local (PT já com ativos) | "O ativo X está em outro local (…). Esta PT é de …." | Sim (só a tag) |
| Local não aceito pelo modelo | "O local do ativo X não é aceito pelo modelo." | Sim (só a tag) |

A recusa devolve só `{ ok: false, message }`, sem o ativo encontrado.

## 3. Proposta

### 3.1 Regra: quando o ativo foi encontrado, ele aparece sempre

`assetFromScan` passa a devolver o ativo também na recusa:

```ts
type ScanOutcome =
  | { ok: true; asset: Asset; places: Location[] }
  | { ok: false; reason: ScanRefusal; message: string; asset?: Asset; code?: string }
type ScanRefusal = "nao_e_ativo" | "nao_encontrado" | "ja_na_pt" | "inativo" | "tipo" | "outro_local" | "local_nao_aceito"
```

`asset` vem em toda recusa em que o ativo foi encontrado; `code` vem em "não encontrado". As regras e a ordem das verificações **não mudam**: só a forma de contar.

### 3.2 Cartão "Ativo lido", também na recusa

O mesmo cartão da leitura aceita (ícone do tipo, **nome** em `type-heading`, **tag · tipo** em monoespaçado, **local** em `type-body`) passa a abrir também quando o ativo foi lido e recusado. Muda só a faixa de baixo:

```
┌───────────────────────────────────────────────┐
│ ATIVO LIDO                                    │
│ ⚙  Bomba de polpa 201                         │
│    BP-201 · QA-PERF-2311 Ativos               │
│    Local  Planta Norte › Caldeiraria          │
│ ───────────────────────────────────────────── │
│ ⊘  Não pode entrar nesta PT                   │
│    O modelo “Trabalho a quente” não aceita    │
│    ativos do tipo QA-PERF-2311 Ativos.        │
│    Aceita: Bomba, Motor, Válvula.             │
│                                   [Ler outro] │
└───────────────────────────────────────────────┘
```

- **Rótulo** "Ativo lido" (`type-label`) no topo do cartão, nas duas situações (aceito e recusado). Responde a "a câmera leu?".
- **Faixa de recusa:** separada por uma linha. Tem ícone `CircleSlash` e título "Não pode entrar nesta PT" (`type-body` 600, tom `stop`), seguidos do **motivo** (`type-body`, `foreground`) e, quando ajuda, do que é aceito (`type-meta`).
- **Tom:**
  - `stop` (texto `st-stop-fg`, borda do cartão `st-stop-border`) para as recusas de regra: tipo, inativo, outro local e local não aceito;
  - `neutral` para "já está nesta PT", que não é erro, com ícone `Info` e o título "Este ativo já está nesta PT".
- **Ação:** só **Ler outro**, que fecha o cartão e volta à câmera. Enquanto o cartão está aberto, a câmera fica pausada (como já acontece no cartão de confirmação), para não ler de novo a mesma etiqueta.
- **Nunca só cor:** ícone e título dizem "não pode entrar", além da cor.
- **Leitor de tela:** a região `status` anuncia "Ativo lido: Bomba de polpa 201, BP-201. Não pode entrar nesta PT: o modelo não aceita ativos do tipo QA-PERF-2311 Ativos.".

### 3.3 Textos dos motivos

O cartão já mostra a tag, então os textos não a repetem e dizem o que fazer.

| Motivo | Título | Texto |
|---|---|---|
| `tipo` | Não pode entrar nesta PT | O modelo “{modelo}” não aceita ativos do tipo {tipo}. **Aceita:** {tipos do modelo, até 5, depois "e mais N"}. |
| `inativo` | Não pode entrar nesta PT | Este ativo está inativo no cadastro. |
| `outro_local` | Não pode entrar nesta PT | Este ativo está em {local do ativo}. Esta PT é de {local da PT}: retire os outros ativos para trocar o local. |
| `local_nao_aceito` | Não pode entrar nesta PT | O modelo “{modelo}” não aceita o local deste ativo ({local}). |
| `ja_na_pt` | Este ativo já está nesta PT | Nada a fazer: ele já está na lista de ativos. |

Sem o ativo encontrado não há cartão: o aviso de uma linha continua, agora com o tom certo e com o que foi lido.

| Motivo | Aviso (tom `stop`, ícone `CircleAlert`) |
|---|---|
| `nao_encontrado` | Nenhum ativo com o código **{código}**. Confira a etiqueta ou digite o código. |
| `nao_e_ativo` | Este QR Code não é de um ativo (lido: “{texto, até 40 caracteres}…”). |

### 3.4 Cores corrigidas

- Recusa: `text-st-danger-fg` → `TONE_TEXT.stop` (`st-stop-fg`).
- Câmera indisponível: `border-st-warn-solid bg-st-warn-surface text-st-warn-fg` → `TONE_BLOCK.attention` (os tokens `st-attention-*`).
- Sucesso continua `st-ok-fg`.

### 3.5 Leitura aceita (só o rótulo)

O cartão de confirmação ganha o mesmo rótulo "Ativo lido". O resto fica como está: Adicionar à PT, Ler outro e a escolha do local quando houver mais de um.

## 4. Fora do escopo

- Mudar as regras de aceitação (tipo, local, inativo, outro local).
- Permitir adicionar um ativo recusado, ou trocar o modelo a partir do painel.
- Som ou vibração na leitura.

## 5. Critérios de aceite

1. Lendo um ativo cujo tipo o modelo não aceita, o painel mostra o cartão "Ativo lido" com nome, tag, tipo e local, e abaixo "Não pode entrar nesta PT" com o motivo e os tipos aceitos.
2. O mesmo cartão aparece nas recusas por ativo inativo, outro local e local não aceito. "Já está nesta PT" aparece em tom neutro.
3. A câmera fica pausada enquanto o cartão está aberto; "Ler outro" volta à leitura.
4. Código sem ativo e QR que não é de ativo mostram o que foi lido.
5. Toda recusa aparece no tom `stop` (vermelho do Design System), com ícone; não existe mais `st-danger` nem `st-warn` no componente.
6. O leitor de tela anuncia o ativo lido e o motivo.
7. A digitação do código ("Ou digite o código") se comporta igual à leitura pela câmera.

## 6. Testes (quando executar)

- `core/assetLookup.test.ts`:
  - cada recusa devolve `reason`, `asset` (quando encontrado) e `message` com os textos da §3.3;
  - "tipo" lista os tipos aceitos (5 e "e mais N");
  - "não encontrado" devolve `code`.
- **Componente:**
  - a recusa por tipo mostra nome e tag do ativo, a faixa "Não pode entrar nesta PT" e o botão "Ler outro";
  - "Ler outro" fecha o cartão;
  - o aceito mostra "Ativo lido".
- **Visual:** capturas em 1440 e 390 px (aceito, recusado por tipo, já na PT, não encontrado), claro e escuro.

## 7. Documentação

`DESIGN.md` › Leitura de QR Code do ativo: "o painel sempre mostra o ativo lido; a recusa vem no próprio cartão, com o motivo e o que é aceito; a câmera pausa até Ler outro".

## 8. Estimativa

Cerca de meio dia, sem banco nem API (a busca do ativo já existe).

## 9. Resultado da execução (02/12/2026)

- **`core/assetLookup.ts`:**
  - `ScanOutcome` recusado agora traz `reason`, `title`, `message` e, conforme o caso, `asset` (sempre que o ativo foi encontrado), `code` (código não encontrado) e `accepts` (tipos aceitos, em ordem alfabética: até 5, depois "e mais N");
  - `ScanContext.modelName` nomeia o modelo na mensagem;
  - `notAnAsset(text)` mostra o que o QR continha (até 40 caracteres);
  - as regras e a ordem das verificações não mudaram.
- **`QrScanDialog`:**
  - cartão "Ativo lido" compartilhado (`ReadAsset`) entre confirmar e recusar;
  - cartão de recusa com o local, a faixa "Não pode entrar nesta PT" (`stop`) ou "Este ativo já está nesta PT" (neutro), o motivo, "Aceita: …" e **Ler outro**;
  - câmera pausada enquanto o cartão está aberto;
  - anúncio completo para o leitor de tela;
  - cores pelos tokens do Design System (`TONE_TEXT.stop`, `TONE_BLOCK.attention`); `st-danger` e `st-warn`, que não existiam, saíram.
- **`NewPermitView`:** passa o nome do modelo.
- **Testes:** `core/assetLookup.test.ts` com 11 testes (motivos, ativo devolvido, tipos aceitos com limite, QR que não é de ativo). Resultado: tsc e eslint limpos; suíte do app completa passando.
- **Visual:** capturas em 1440 e 390 px no modo demonstração (modelo "Intervenção elétrica (NR-10)" lendo "PC-01 · Picador de toras", que é recusado por tipo; código inexistente; ativo aceito).
- Sem banco, API ou script do Supabase.

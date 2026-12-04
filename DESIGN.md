---
name: PTW — Permissão de Trabalho
description: Aplicação de Permissão de Trabalho (Permit One) no SGI Forces Design System v2.0 — azul da marca #1559cc, paleta slate, fonte Noto Sans embutida, superfícies brancas, estados semânticos e menu único por permissões.
colors:
  primary: "#1559cc"
  primary-foreground: "#ffffff"
  background: "#ffffff"
  foreground: "#0f172a"
  card: "#ffffff"
  secondary: "#f1f5f9"
  muted: "#f1f5f9"
  muted-foreground: "#64748b"
  border: "#e2e8f0"
  input: "#cbd5e1"
  ring: "#447ad6"
  surface-canvas: "#f8fafc"
  surface-well: "#f1f5f9"
  surface-fixed: "#e2e8f0"
  surface-row: "#ffffff"
  destructive: "#dc2626"
  destructive-text: "#b91c1c"
  st-ok-surface: "#f0fdf4"
  st-ok-border: "#bbf7d0"
  st-ok-fg: "#15803d"
  st-ok-solid: "#16a34a"
  st-pending-surface: "#eff6ff"
  st-pending-border: "#bfdbfe"
  st-pending-fg: "#1d4ed8"
  st-pending-solid: "#2563eb"
  st-attention-surface: "#fffbeb"
  st-attention-border: "#fde68a"
  st-attention-fg: "#92400e"
  st-attention-solid: "#f59e0b"
  st-stop-surface: "#fef2f2"
  st-stop-border: "#fecaca"
  st-stop-fg: "#b91c1c"
  st-stop-solid: "#dc2626"
  st-neutral-surface: "#f1f5f9"
  st-neutral-border: "#e2e8f0"
  st-neutral-fg: "#475569"
  st-neutral-solid: "#94a3b8"
  primary-hover: "#124cad"
  primary-soft: "#eaf0fa"
  border-strong: "#cbd5e1"
  brand-navy: "#0a2540"
  brand-blue: "#1068eb"
typography:
  page:
    fontFamily: "Noto Sans Variable, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 700
    lineHeight: "2.125rem"
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Noto Sans Variable, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: "1.5rem"
    letterSpacing: "-0.01em"
  heading:
    fontFamily: "Noto Sans Variable, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: "1.5rem"
  subtitle:
    fontFamily: "Noto Sans Variable, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: "1.5rem"
    letterSpacing: "-0.005em"
  section:
    fontFamily: "Noto Sans Variable, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: "1.25rem"
  body:
    fontFamily: "Noto Sans Variable, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: "1.25rem"
  field:
    fontFamily: "Noto Sans Variable, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: "1.25rem"
  label:
    fontFamily: "Noto Sans Variable, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: "1rem"
  meta:
    fontFamily: "Noto Sans Variable, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: "1rem"
  data:
    fontFamily: "ui-monospace, SF Mono, SFMono-Regular, Menlo, Monaco, Consolas, Liberation Mono, monospace"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: "1rem"
    fontFeature: "tnum"
  data-title:
    fontFamily: "ui-monospace, SF Mono, SFMono-Regular, Menlo, Monaco, Consolas, Liberation Mono, monospace"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: "1.5rem"
    fontFeature: "tnum"
rounded:
  sm: "4px"
  md: "6px"
  lg: "8px"
  xl: "12px"
  full: "9999px"
spacing:
  "1": "4px"
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "6": "24px"
  "8": "32px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    typography: "{typography.field}"
    rounded: "{rounded.md}"
    padding: "0 10px"
    height: "36px"
  button-primary-touch:
    height: "44px"
  button-outline:
    backgroundColor: "{colors.background}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.md}"
    padding: "0 10px"
    height: "36px"
  button-stop:
    backgroundColor: "{colors.destructive}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.md}"
    height: "44px"
  input:
    backgroundColor: "{colors.background}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.md}"
    padding: "4px 10px"
    height: "36px"
  status-badge-ok:
    backgroundColor: "{colors.st-ok-surface}"
    textColor: "{colors.st-ok-fg}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "2px 8px"
  status-badge-pending:
    backgroundColor: "{colors.st-pending-surface}"
    textColor: "{colors.st-pending-fg}"
    rounded: "{rounded.full}"
    padding: "2px 8px"
  status-badge-attention:
    backgroundColor: "{colors.st-attention-surface}"
    textColor: "{colors.st-attention-fg}"
    rounded: "{rounded.full}"
    padding: "2px 8px"
  status-badge-stop:
    backgroundColor: "{colors.st-stop-surface}"
    textColor: "{colors.st-stop-fg}"
    rounded: "{rounded.full}"
    padding: "2px 8px"
  status-badge-neutral:
    backgroundColor: "{colors.st-neutral-surface}"
    textColor: "{colors.st-neutral-fg}"
    rounded: "{rounded.full}"
    padding: "2px 8px"
  card:
    backgroundColor: "{colors.card}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.lg}"
    padding: "20px"
---

# Design System: PTW — Permissão de Trabalho

## Overview

**Direção visual: SGI Forces Design System v2.0 (adotado em 24/11/2026)**

> **Fonte visual:** `FORCE-SGI/PTW-digital-design-system.html` (SGI Forces — Design System v2.0, derivado dos protótipos Backoffice e Front-Office). Onde este arquivo e aquele divergirem em cor, tipografia, raio, sombra ou componente, vale o design system SGI; a seção "SGI Forces Design System" no fim deste arquivo lista o mapeamento para o código e o que ficou de fora.

Ferramenta de segurança operacional com fundo claro, cartões brancos, bordas suaves e marca azul-violeta nas ações e na navegação. A paleta de estados conserva seu significado próprio (liberado, sua vez, revisar, parado). Quem abre uma PT precisa achar a próxima ação no mesmo lugar em toda tela, ler o estado sem interpretar e não se enganar sobre o que é perigoso.

A densidade é de produto operacional: escala tipográfica fixa em rem, grade de 4 px, uma moldura de página única encostada à esquerda, quatro modelos de tela e nenhum outro. Hierarquia vem de estrutura (h1 → h2 → h3, linhas com divisória, painel lateral) e não de texto explicativo ou decoração. Tema claro.

**Key Characteristics:**
- Fundo slate-50 `#F8FAFC`, cartões brancos, tinta slate-900 `#0F172A`, ações no azul da marca `#1559CC` (hover 85% com preto), seleção azul suave (9%) com texto azul escuro; a planta troca a marca escolhendo um template (Azul, Esmeralda, Índigo, Uva, Laranja, Vermelho) e pode dar ao botão primário uma cor própria (SPEC 022).
- Cinco tons de estado, sempre acompanhados de ícone ou palavra.
- Moldura de 72rem encostada à esquerda, título na mesma borda em todas as telas.
- Uma primária preenchida por região; destrutivo nunca no lugar da primária.
- Alvos de toque ≥ 44 px abaixo de `md`.
- Fonte do sistema para texto; monoespaçada do sistema só para protocolos, TAG, EQUNR, datas e IDs.

## Colors

Paleta clara com marca própria e cinco famílias semânticas de estado independentes do tema.

### Primary
- **Marca** (`primary`): azul-violeta por padrão, com texto branco (contraste ≥ 4,5:1); uma ação principal por região. O hover mantém esse contraste. A planta pode configurar sua marca pelo tema.

### Neutral
- **Branco** (`background`, `card`, `surface-row`): fundo da página, cartões e linhas.
- **Tinta** (`foreground`): texto principal.
- **Cinza de Apoio** (`muted-foreground`): rótulos, meta, contagens, ícones de linha.
- **Divisória** (`border`) e **Contorno de Campo** (`input`, L 0.63): linhas de tabela e bordas de campo; o contorno de campo tem ≥ 3:1 contra o branco e contra o poço, para que o que se preenche se reconheça de relance. Botões de escolha (toggle) usam o mesmo contorno; o escolhido é tonal (fundo `secondary`, texto em tinta, anel de 2 px em tinta), sem preenchimento de marca: ele fica reservado à ação principal; botão primário desativado vira superfície `muted` com texto `muted-foreground`, sem opacidade; botões de ação em contorno usam a divisória, mais clara.
- **Anel de Foco** (`ring`): foco visível na cor de marca, com contorno de duas cores quando aplicável.
- **Superfícies tonais** (`surface-canvas` < `surface-well` < `surface-row`; `surface-fixed` é o poço mais escuro para itens fixos do produto): profundidade por tom, não por sombra.

### Status (Cor de estado)
Cada tom tem quatro papéis: `surface` (fundo suave), `border` (borda de bloco), `fg` (texto/ícone, ≥ 4.5:1 sobre a própria superfície) e `solid` (pontos, barra de acento à esquerda, marcadores de etapa).
- **ok — Verde Liberado** (`st-ok-*`): concluído, assinado, liberado, em uso.
- **pending — Azul Sua Vez** (`st-pending-*`): a ação está com você ou em andamento (sua vez, em análise, emitida, entregue, rascunho de versão a ativar).
- **attention — Âmbar Revisar** (`st-attention-*`): precisa de revisão ou vence em breve (devolvida, expirada, revisar, modelo sem versão ativa).
- **stop — Vermelho Parado** (`st-stop-*`): falhou, bloqueado, parado (suspensa, fora da faixa, equipamento com outra PT aberta, erro).
- **neutral — Cinza Aguardando** (`st-neutral-*`): aguardando outra pessoa, rascunho de PT, finalizado sem destaque.
- **Vermelho de Ação** (`destructive`, `destructive-text`): botão Parar (preenchido) e texto de ações de remoção. `destructive-text` é o vermelho mais escuro para texto vermelho sobre branco.

### Named Rules
**Marca e estado são independentes.** Marca identifica navegação/ação; estado usa somente `StatusBadge` / `TONE_*`. Parar e confirmação destrutiva continuam vermelhos.

**The Nunca Só Cor Rule.** Todo tom de estado vem com ícone ou palavra (`StatusBadge` exige texto; ícones isolados têm `aria-label`). Quem não distingue verde de vermelho lê o mesmo estado.

**The Um Significado Por Tom Rule.** Escolha o tom pelo significado da tabela acima, nunca pela estética. Azul não é "destaque", é "sua vez".

## Typography

**Display Font:** nenhuma; o sistema não tem tipo de exibição.
**Body Font:** fonte do sistema (system-ui, Segoe UI, Roboto…), conforme o SGI Forces Design System
**Label/Mono Font:** monoespaçada do sistema (ui-monospace, Consolas, Menlo), algarismos tabulares.

**Character:** Uma sans neutra e estável para tudo que se lê; a mono aparece só onde um código precisa ser comparado caractere a caractere.

### Hierarchy
Os papéis são utilitários `type-*`; use-os em vez de combinar tamanho e peso à mão.
- **Página** (`type-page`, 700, 28/34, −0.03em): o único `h1` de cada tela.
- **Título** (`type-title`, 600, 18/24): títulos de diálogo, destaques de cartão de trabalho e **nome da etapa** (PT, Testar, Fluxo, prévia da importação).
- **Subtítulo** (`type-subtitle`, 600, 16/24): **seção de formulário** e "Assinaturas" da etapa (com linha embaixo); áreas "Preencher"/"Assinar" do Fluxo e da prévia.
- **Seção** (`type-heading`, 600, 16/24): `h2` de `PageSection`, sem ícone e sem cartão.
- **Grupo** (`type-section`, 600, 14/20): `h3` de grupo ou cartão.
- **Corpo** (`type-body`, 400, 14/20): texto corrido, valores de propriedade.
- **Campo** (`type-field`, 500, 14/20): legenda de grupo de controles, mesmo peso de um rótulo de campo.
- **Rótulo** (`type-label`, 600, 12/16, em tinta, caixa normal): rótulo de propriedade (`dt`) e cabeçalhos de metadados/visualização. Caixa alta é só do `type-th` (tabela) e da folha impressa, que têm estilo próprio.
- **Meta** (`type-meta`, 400, 12/16, cinza): linha de meta do cabeçalho, contagens, datas.
- **Dado** (`type-data`, mono 12/16, tabular) e **Dado-título** (`type-data-title`, mono 600 18/24): códigos como PT‑…, CCM‑…, tag de ativo.

Títulos usam `text-wrap: balance`; parágrafos `pretty`. Datas, contagens, células de tabela e selos usam algarismos tabulares.

### Named Rules
**The Mono Só Para Código Rule.** A monoespaçada apenas para identificadores (número da PT, tag de ativo). Nunca para nomes de serviço, títulos ou texto.

**The Escala Fixa Rule.** Tamanhos em rem e fixos; nada de `clamp` ou escala fluida. O zoom do navegador continua valendo.

## Layout

**Moldura única.** O `main` tem `px-4 md:px-6 lg:px-8` e `pt-4 md:pt-6`. Dentro dele, toda tela renderiza exatamente um `Page`: largura total até 72rem (1152 px), **encostado à esquerda**, nunca centralizado. A borda esquerda do título é a mesma em todas as telas e em todos os monitores; a sobra em telas largas fica à direita. Nenhuma tela define outro `max-w` no contêiner da página.

**Conteúdo estreito** (`Narrow`) alinha à esquerda dentro da moldura: formulários até 40rem (≈ 65ch), árvores e listas simples até 48rem. Tabelas e quadros usam a largura inteira. Estados vazios também ficam alinhados à esquerda.

**Quatro modelos de tela, e nenhum outro:**
- **A. Lista** (Quadro, Modelos, Listas, **Ativos**, **Locais**): cabeçalho → barra de ferramentas → tabela (`DataTable`, paginada) sem cartão. Ativos e Locais: a linha abre a página própria do registro (`#ativos/<id>`, `#locais/<id>`, "← Ativos"/"← Locais", seções Cadastro · Onde está/Dentro de · Relações/Sublocais · Ativos · PTs/Cargos; "Editar" abre o formulário em diálogo; "Inativar" no ⋯ com confirmação e Desfazer, pois ativo e local não são apagados). Locais aparece na ordem da hierarquia, com recuo por nível e a coluna "Dentro de".
- **B. Lista‑detalhe** (Tipos, Auditoria): lista de 20rem à esquerda + detalhe de leitura à direita; no celular, o toque abre o detalhe em tela própria com "← Lista".
- **Cadastros com registro próprio** (Ativos, Locais, Pessoas): tabela de todos (modelo A) e, ao tocar na linha, a página do registro (`#ativos/<id>`, `#locais/<id>`, `#pessoas/<id>`) com "← de onde veio". Na tabela de Pessoas, a coluna Cargos mostra cada cargo uma vez (com "(vencido)" em âmbar só quando todas as concessões venceram) e a coluna Conta só a exceção.
- **Quadro**: o serviço fica sob o número em cinza; ativo e local dividem uma coluna ("Ativo · Local"); nenhuma coluna pode ser cortada em 1440 px.
- **Uma ação preenchida por tela na PT**: o botão preto é o do bloco de ações do cabeçalho; o do rodapé da etapa é contorno. Em Minha área, "Parar" é vermelho cheio só com o trabalho rodando; em PT já parada é contorno vermelho. Editar é preenchido nas três páginas de registro (Ativo, Local, Pessoa).
- **Editor do Fluxo**: cada etapa é um cartão branco com borda (campo editável sempre sobre branco); alternadores (Cargo | Pessoa) usam o estilo suave de seleção, nunca preto; o resumo "Assina: …" só aparece quando a assinatura é de uma pessoa nomeada.
- **Sem repetir**: seção única com o mesmo nome da etapa não ganha segundo título; etapa ainda não alcançada mostra os cargos que assinam, sem a lista de nomes; "Registrado" na Auditoria é cinza (só "Negado" chama atenção); serviço de desenvolvimento parado (DBeaver) não é alerta no rodapé.
- **C. Registro** (Modelo, Versão, Lista; a PT é a exceção abaixo): link de volta → cabeçalho → abas na coluna principal + `SidePanel` de 20rem a partir de `xl`, fixo no topo (ações em cima, propriedades embaixo). Abaixo de `xl` as ações vêm antes do conteúdo e as propriedades aparecem numa lista compacta logo abaixo delas (não existe aba Resumo). A **PT** não usa painel lateral. O cabeçalho lê numa ordem só: **número** (h1, `type-page`) → **serviço** (escopo, `type-title` 400, em `foreground`) → **faixa de cabeçalho** acima das abas, separada por uma linha, para o formulário ocupar a largura inteira da moldura. Na faixa (SPEC 023), a partir de `md`: primeiro os **dados** na largura inteira da moldura, em grade, rótulo (`type-label`) sobre valor, cada um uma vez: Local (caminho, último nível em 500, código em `type-data`), Ativo(s) (nome + código), Janela, Modelo, Solicitante, Revisão; duas colunas no tablet, três a partir de `lg`. Abaixo deles, duas colunas iguais: à esquerda o bloco `EstadoAutorizacao` (o **único** lugar do estado: sem selo nem linha de meta repetindo estado, modelo ou código do local; quando o título do bloco não é o nome do estado, como "Parada registrada" ou "Trabalho liberado", a última linha diz "Estado: Suspensa · Trabalho não liberado."), seguido do painel elétrico quando o modelo tem; à direita um cartão (borda, fundo `card`, 16 px) com "Próxima: …" → a primária na largura do cartão → secundárias e **Parar** numa linha só, dividindo a largura, Parar sempre no fim; motivos de bloqueio logo abaixo. As secundárias, em ordem: **Editar dados** (SPEC 029: contorno com lápis, só para o solicitante em rascunho ou devolvida; ativo mesmo com Enviar bloqueado, desativado sem servidor), Devolver, Prorrogar. O menu ⋯ da PT tem só Imprimir em branco e Excluir rascunho. As duas colunas têm a mesma altura (o bloco de estado estica). Sem próxima pessoa nem ação (PT encerrada), o estado ocupa a linha toda. No celular (abaixo de `md`) a ordem é de segurança: estado → cartão de ações → dados (uma coluna para Local, Ativo, Janela e Modelo; Solicitante e Revisão lado a lado). No DOM a ordem é sempre estado → ações → dados (leitor de tela ouve o estado primeiro); só a ordem visual muda a partir de `md`. A barra fixa "Parar o trabalho" do celular reserva espaço no fim da página, não no meio. A PT abre direto na aba Formulário (Formulário · Equipe · Histórico). A prévia de importação também é registro: lista do que será criado na coluna principal, arquivo, totais e "Criar rascunho" no painel.
- **D. Trabalho do dia** (Minha área): cabeçalho → quadro de colunas; no celular, colunas empilhadas com "Em campo" primeiro. Cada coluna mostra os primeiros 30 cartões; o resto vem por "Mostrar mais 30 · N de M" (botão contorno na largura da coluna, depois dos cartões), para que uma pessoa com milhares de PTs abertas tenha o quadro na hora.
  - **SPEC 034 (03/12/2026):** com servidor, Minha área chega em páginas de 200 PTs (as que mudaram por último primeiro). Enquanto há mais, uma faixa `bg-muted/60` abaixo dos blocos diz "Mostrando N de M PTs da sua área, as que mudaram por último." com o botão contorno "Carregar mais" ("Carregando…" enquanto busca). As contagens dos blocos são das PTs lidas. Na demonstração (tudo em memória) a faixa não aparece.

**Responsivo.** Abaixo de `md`: uma coluna, `px-4`, sem rolagem horizontal da página. Prefira empilhar em coluna a linhas largas de controles. Revisar em 390 / 768 / 1024 / 1440 px.

**Ritmo (grade de 4 px):**
| Entre | Valor |
|---|---|
| link de volta → título | 8 |
| título → meta | 4 |
| cabeçalho → abas/barra | 16 |
| barra → conteúdo | 12 |
| seção → seção | 32 |
| padding de cartão | 16 (12 no celular / cartão `sm`) |
| linhas de propriedade | 8 |
| colunas lado a lado | 24 |

**The Proximidade Rule.** O espaço dentro de um grupo é sempre menor que o espaço entre grupos.

## Elevation & Depth

Plano por padrão. Profundidade vem de tom (`surface-canvas` / `surface-well` / `surface-fixed` / `surface-row`) e de linha (divisórias de 1 px, anel de 1 px em `foreground/10` nos cartões). Não há vocabulário de sombra próprio; sombras só existem nas camadas flutuantes herdadas do shadcn (popover, menu, diálogo, toast). Campos embutidos em linhas removem a sombra (`shadow-none`) e ganham fundo `surface-row` ao passar o mouse ou focar.

**The Tom Antes de Sombra Rule.** Para separar uma área, mude o tom da superfície ou use uma divisória; não adicione sombra.

## Shapes

Cantos suavemente arredondados a partir de uma base de 10 px (`--radius: 0.625rem`): `sm` 6 px, `md` 8 px (selos de estado), `lg` 10 px (botões, campos), `xl` 14 px (cartões). Círculos só em marcadores de etapa (28 px, borda de 2 px ou preenchido com `solid`). A barra de acento de estado é uma faixa de 3 px na borda esquerda, cor `solid`. Bordas de 1 px; borda tracejada indica uma escolha opcional ainda vazia.

## Components

### Buttons
Contidos e firmes; a hierarquia é feita por preenchimento, não por cor.
- **Shape:** cantos de 10 px (`rounded.lg`).
- **Altura:** 44 px abaixo de `md`, 36 px acima (`h-11 md:h-9`; ícones `size-11 md:size-9`). Exceção: botões do painel de ação da PT ficam com no mínimo 44 px em todos os tamanhos (ação de segurança); rótulo longo ("Preencher e assinar: …") quebra em duas linhas, nunca é cortado.
- **Primary:** marca (`primary`) com texto contrastante. **Uma primária preenchida por região** (cabeçalho, painel, cartão, diálogo).
- **Outline:** secundárias; até 2 no cabeçalho, à esquerda da primária.
- **Ghost:** "+ Item" no cabeçalho de seção, ações de linha, link de volta.
- **Stop:** vermelho preenchido (`destructive`), só para Parar (e Devolver a PT no fluxo de assinatura). Parar fica sempre visível.
- **Destructive:** fundo vermelho a 10% e texto vermelho; confirmação de remoção. No cabeçalho, remover aparece como item do `⋯` ou contorno com texto `destructive-text`, nunca como primária.
- **Hover / Focus:** primária escurece para 80%; contorno e fantasma ganham `muted`. Foco: borda `ring` + anel de 3 px a 50%. Pressionar desloca 1 px para baixo.
- **Rótulo:** verbo + objeto, idêntico em todo lugar onde a mesma ação aparece ("Nova versão", "Novo ativo").

### Status Badge (`StatusBadge`)
- **Style:** superfície do tom + texto `fg`, 8 px de canto, `type-meta` 500, ícone de 14 px opcional + palavra obrigatória, sem quebra de linha.
- **Variações de tom:** `TONE_BADGE` (selo), `TONE_BLOCK` (aviso/banner com borda), `TONE_TEXT` (linha de motivo, ícone), `TONE_SOLID` (ponto, barra de acento, marcador de etapa).
- **Posição:** selo de Estado/Situação fica na linha de meta do cabeçalho, não em linha própria. Exceção: o detalhe da PT não tem selo; o estado está só no bloco `EstadoAutorizacao`.
- O selo cinza (`secondary`) é só para a contagem ao lado do título.

### Cards / Containers
- **Corner Style:** 14 px.
- **Background:** branco, anel de 1 px em `foreground/10`.
- **Shadow Strategy:** nenhuma (ver Elevation & Depth).
- **Internal Padding:** 16 px (12 px no tamanho `sm`).
- **Uso:** só painel lateral, cartões de trabalho (Minha área, etapa da PT) e blocos do detalhe no modelo B. Tabelas, listas e árvores **sem cartão** (linhas com divisória e cabeçalho de colunas). Nunca cartão dentro de cartão; nunca caixa cinza envolvendo cartões.

### Inputs / Fields
- **Style:** borda de 1 px em `input` (≥ 3:1), fundo branco nos formulários (transparente nas barras), 10 px de canto, 44 px abaixo de `md`, 36 px acima.
- **Focus:** borda `ring` + anel de 3 px a 50%.
- **Error / Disabled:** `aria-invalid` deixa a borda vermelha com anel vermelho a 20%; desativado a 50% de opacidade.
- **Campo embutido em linha** (nome de etapa, título de seção, texto da assinatura; um só componente, `InlineName` em `FormEditor`): sublinhado tracejado de 1 px (`input`) em repouso, ícone de lápis ao passar o mouse, `surface-row` e sublinhado cheio ao focar. Etapa obrigatória (SPEC 027: Solicitação, Emissão, Aceite no campo, Entrega, Aceite da área) tem o nome editável como as demais; ao lado, o selo `Badge outline` **"Obrigatória"** com cadeado de 12 px (neutro: descreve o modelo, não o estado de uma PT) e um ⓘ (`InfoTip`) com o papel da etapa (`type-label`, ex.: "Etapa de emissão", para quem renomeou), o porquê (1–2 frases) e "Pode renomear e escolher quem assina; não pode remover nem mover." (`type-meta`). No celular, selo e ⓘ descem para baixo do nome. O mesmo selo no Fluxo somente leitura. A palavra "esqueleto" não aparece na interface. **Etapa livre (SPEC 030).** O "+" (nova etapa) aparece antes da Emissão, entre Emissão e Aceite no campo e entre Aceite no campo e Entrega; nunca entre Entrega e Aceite da área nem depois dele (no lugar do "+", só a linha). Ao lado do nome da etapa livre, em `type-meta`, o estado da PT enquanto ela é a etapa da vez ("Com a PT em análise", "Com a PT Emitida", "Com a PT Ativa") e um ⓘ (`InfoTip`) com "Etapa livre" (`type-label`), que ela não muda o estado e como torná-la opcional por PT ("Obrigatória só quando"); depois da Emissão, que os campos do módulo elétrico não ficam ali; na fase Ativa, que a janela vencida ou a parada sem retomada a pulam (`type-meta`). No celular, o texto e o ⓘ descem para baixo do nome. Com mais de 6 etapas, o trilho do Fluxo não encolhe os blocos no desktop: cada um mantém a largura mínima e o trilho rola de lado, como no celular.
- O título da página nunca é um campo editável. Renomear é uma ação ("Renomear" no `⋯` ou dentro de "Editar"). Em Tipos, a linha é texto (ícone + nome + "Em uso"); o lápis transforma só aquela linha em campo, que salva ao digitar (Enter ou sair encerra, Esc restaura).
- Lista de pessoas mostra só a exceção de conta ("Sem login", "Revisar"); "Conta ativa" fica no detalhe. Rótulo com tooltip leva um ícone de info de 12 px, nunca sublinhado pontilhado. Nos detalhes de Local e Ativo, a ação de seção é sempre ghost no cabeçalho; botão-link de valor leva `-ml-2` para alinhar com os outros valores; chips de relação têm o mesmo estilo (`type-data` sobre `surface-well`) e o verbo fica em `type-body`.

### Navigation
Barra lateral do shadcn à esquerda; barra superior de 48 px com divisória. Link de volta acima do título só em páginas de detalhe, com o nome real do pai ("← Solicitações de PT"), nunca só "Voltar". Abas **ou** barra de ferramentas abaixo do cabeçalho, nunca as duas no mesmo nível. Histórico da PT: um só nível sob as abas (Todos · Assinaturas · Negados · Revisões). Quadro: a célula da PT leva o serviço (escopo) em `type-body` sob o número. Motivo de bloqueio de permissão (Retomar, Assinar): `neutral` com cadeado, não `stop`; a primária bloqueada vai em contorno. No bloco de estado só título e ícone levam o tom; o texto explicativo fica em `foreground`. Em Minha área, o cartão Aguardando tem a linha de ação em `type-meta`. Botão de enviar/assinar do cartão da etapa, enquanto faltam respostas: contorno.

### PageHeader
Anatomia fixa: link de volta (opcional) → linha do título (`h1` + contagem em selo cinza só em listas; ações à direita) → uma linha de meta cinza. Ações: 1 primária à direita de tudo, até 2 secundárias em contorno, o resto no menu `⋯` ("Mais ações"). Abaixo de `md` as secundárias vão para o `⋯`; a primária fica na linha do título se o rótulo tiver até 2 palavras e o título até 20 caracteres, senão ocupa uma linha própria em largura total abaixo do meta. Itens do menu com conteúdo pedem confirmação em popover. Código como título usa `type-data-title`.

### PageSection e PropertyList
`PageSection`: `h2` 16/600 sem ícone e sem cartão, ação fantasma opcional à direita, conteúdo 12 px abaixo; seções consecutivas ficam 32 px apart. `PropertyList`: coluna de rótulos de 7rem (`type-label`) + valor `type-body`, 8 px entre linhas.

### SidePanel (painel de ação)
Coluna de 20rem a partir de `xl`, fixa no topo. Ordem sempre igual: estado → próxima pessoa → primária → secundárias; propriedades abaixo de uma divisória. Fluxo da PT (Assinar, Devolver, Parar, Entregar, Retomar, Prorrogar) mora aqui. **Prorrogar** é secundária (contorno, ícone de calendário), entre Devolver e Parar, e só aparece para quem pode emitir a PT, com ela emitida ou ativa e a janela ainda aberta; sem servidor fica desativada com o motivo. O diálogo pede "Novo fim" (data + hora, com "No máximo até …" quando o modelo tem prazo) e "Justificativa" (até 500); o Histórico mostra "Janela prorrogada: até DD/MM HH:MM → até DD/MM HH:MM · justificativa" com ícone de calendário, cinza.

### ListToolbar
Ordem fixa: busca (20rem no desktop, largura total no celular, ícone de lupa, botão de limpar) → filtros (segmentado se ≤ 4 opções, seleção se mais) → "Limpar filtros" só com filtro ativo → total "N de M <coisas>" encostado à direita sempre que alguma linha está escondida (inclusive por filtro padrão, como "Em andamento" no Quadro; sem nada escondido, "M <coisas>") (`type-meta`, anunciado em `aria-live`). O total aparece só aqui. Empilha em contêineres estreitos. **Carregando** (Quadro e Ativos, quando o servidor pagina a lista): a página anterior continua na tela, esmaecida e com `aria-busy`, até chegar a próxima; a busca espera uma pausa na digitação antes de perguntar; falha vira a frase "Não foi possível carregar a lista: …". Com muitos filtros (Auditoria), `filtersBelow` põe os filtros e "Limpar filtros" numa linha própria abaixo da busca.

### Diálogos e folhas
Criar e editar registros curtos (Local, Ativo, Pessoa, Lista) em modal: Dialog no desktop, Sheet de baixo no celular. **Tamanho fixo entre abas** (`h-[min(42rem,90svh)]`): trocar de aba não faz o modal pular. Rodapé à direita, primária por último, Cancelar à esquerda dela; no celular empilhado, primária em cima, largura total. Configuração em lista edita na própria linha e salva ao sair do campo; conteúdo longo edita na própria aba com meta "Alterações salvas". O detalhe do modelo B é sempre leitura.

**Retorno das operações.** Enviar, Assinar, Devolver, Retomar, Prorrogar e Parar aguardam a resposta final antes de fechar o diálogo ou anunciar a conclusão. Durante a espera, mostram "Registrando…", bloqueiam repetição e fechamento; uma recusa mantém os campos e um alerta persistente com o motivo, permitindo corrigir e tentar novamente. "Servidor fora do ar" é reservado à indisponibilidade, nunca a erro de permissão ou versão desatualizada. Parar sem conexão continua disponível: o aviso diz "Parada guardada neste aparelho", aguardando envio ao servidor, e orienta parar com segurança e avisar a área.

Trocar entre folha de celular e diálogo de computador preserva os campos, a escolha do motivo de parada e o feedback, inclusive com a requisição pendente ou recusada. `PermitActDialog` mantém a mesma árvore de componentes e muda só a apresentação; até datas e horas digitadas pela metade permanecem no campo. Em Prorrogar, um valor incompleto ou inválido bloqueia a confirmação até ser corrigido. Fechar e reabrir inicia um formulário novo.

### Remover
- **Item solto** (uma linha, uma opção, uma relação, uma assinatura, seção vazia): remove na hora e mostra toast com **"Desfazer"**, que devolve o item no mesmo lugar.
- **Coisa com conteúdo** (etapa com seções, seção com perguntas, versão, lista): `ConfirmRemove`, popover que pergunta "Remover “nome”?", diz o que vai junto e confirma com botão destrutivo.
- Ações de linha (editar, adicionar filho, remover) ficam no fim da linha, sempre visíveis (nunca só no hover), com nome acessível.
- **Tipos** (local, ativo, cargo, relação): tipo sem uso sai na hora com "Desfazer"; tipo em uso não sai: a linha oferece **Desativar** (deixa de ser oferecido; o que já usa continua mostrando, com selo cinza "Inativo") e **Reativar**. O tipo do sistema ("parte de", que define a trava de equipamento) mostra um cadeado com o motivo: pode ser renomeado, nunca removido nem desativado.

### Itens de formulário
**Cinco níveis, iguais em toda tela de formulário** (PT, Testar, respostas só leitura, diálogo Assinar):
1. **Etapa** = o cartão (`rounded-xl`): marcador de 28 px + nome `type-title` 18/600 + estado. A etapa da sua vez é branca com contorno de 2 px em tinta; as outras ficam no tom `surface-canvas` com borda de 1 px.
2. **Seção** = `FormSectionHeader`: `type-heading` 16/600 (um degrau abaixo do nome da etapa, 18/600) e, quando houver, um subtítulo `type-meta` de uma linha; a linha `foreground/20` que atravessa a coluna fica sempre abaixo do subtítulo, "Falta N" em cinza à direita. No Escopo da PT toda seção tem subtítulo; 40 px entre seções, 24 px da linha até a primeira pergunta. "Assinaturas" usa o mesmo cabeçalho (só quando a etapa tem formulário). Em cada seção (as do Escopo, as das etapas, as respostas e as Assinaturas de etapa com formulário) o título e o subtítulo ficam no branco do cartão; só o corpo, com os campos, fica num bloco cinza bem claro (`surface-canvas`, raio 8, 24 px por dentro, 16 px no celular), 16 px abaixo da linha, com os campos em branco: a constante `SECTION_BLOCK` de `FormFill`, fonte única. Na PT em assistente são três blocos brancos separados, com a mesma borda e sombra de `PanelCard`: o trilho de etapas, a etapa aberta e o cartão lateral. O bloco de estado neutro (Rascunho) fica branco com borda, não cinza.
3. **Pergunta** = `type-field` 14/500 em tinta, 8 px acima do controle. Rótulo de coluna dentro de linha repetida e subcampo (Documento, ponto de isolamento): 12/500 em tinta. "Linha N"/"Ponto N": `type-label` cinza.
4. **Campo** = superfície branca com contorno `input` (≥ 3:1), 44/36 px; escolhas em botão contorno, a escolhida tonal com contorno. **Só leitura** = texto puro, sem caixa: rótulo `type-label` cinza sobre o valor `type-body` 400 em tinta.
5. **Instrução/detalhe** = `type-meta` cinza colada ao rótulo; aviso = poço cinza com ícone.

**Leitura da etapa em preenchimento.** A etapa da sua vez ocupa a largura inteira do cartão, em todas as larguras: título da etapa → seções → perguntas → controle → ajuda ou motivo. Depois do formulário vem a seção "Assinaturas" (texto, sem caixa: uma caixa branca pareceria campo) e, no rodapé, o botão com o motivo ao lado quando desativado ("Faltam 3 respostas" em cinza; "Bloqueada por uma resposta: …" em `stop`). Etapas só leitura (concluída, aguardando) mostram as respostas ao lado de "Assinaturas" a partir de `@2xl`; a etapa futura mostra só uma linha por seção ("Seção · N perguntas") e quem assina, sem cabeçalhos, e "Ainda não chegou" em texto cinza, sem selo. **Um sinal só:** nenhum ícone de ✓ por item e nenhum selo "Completa"/"Impede a etapa" por seção; a seção mostra só "Falta N" em cinza, e o motivo que trava fica embaixo do item que trava (`stop`, ícone + palavras). Pergunta com o mesmo nome da seção não repete o título (fica só para leitor de tela). **Avisos** são um poço cinza (`surface-well`, sem borda) com ícone de informação e texto cinza: lê-se, não se preenche; uma sequência de 3 ou mais avisos com rótulos próprios (a tabela de classes do papel) vira uma linha "Consultar · Classe 5, Classe 4, …" que abre uma tabela compacta; escolhida uma opção com o mesmo rótulo de um aviso ("Classe 4"), o detalhe dele aparece junto da resposta (`core/formLayout.ts`). **Marcação:** até 6 opções, botões; mais de 6, seleção com busca (`SearchSelect`; múltipla: `PickList`). O mesmo vale para Pessoa e para toda seleção do formulário (ativo, energia e "Aplicado por" dos pontos de isolamento).

**Gramática do formulário (o que é campo, rótulo, instrução e detalhe).**
- **Campo** (preenchível): fundo branco, borda de 1 px em `input`, 44/36 px de altura, anel de foco; texto curto e seleções até 36rem (`max-w-xl`), texto longo até 42rem, verificações na largura inteira. Botões de escolha em contorno branco; o escolhido fica preto. Sem resposta = campo vazio ou nenhum botão preto; a seção diz "Falta N".
- **Seleção com busca** (`SearchSelect`, `PickList`): lupa à esquerda, seta para baixo à direita, texto "Buscar na lista…" / "Buscar no cadastro…"; ao abrir, o cursor já está na busca. **Seleção simples** (até 6): só a seta. **Texto**: sem ícone.
- **Rótulo** (a pergunta): `type-field` em tinta, logo acima do controle (8 px); **obrigatório leva um asterisco vermelho** (`RequiredMark`, `text-destructive-text`, lido como "obrigatório" por leitor de tela) e **nada marca o opcional** (SPEC 018); a legenda "* Campo obrigatório" (`RequiredLegend`) fica no rodapé da tela. Subcampo (Documento, ponto de isolamento): 12/500 em tinta.
- **Instrução** ("Permitido: …", "Formato …", dica do anexo, "Mínimo N …"): `type-meta` cinza, **entre o rótulo e o controle**, colada ao rótulo (2 px). Sempre nesse lugar.
- **Detalhe** (Aviso, detalhe da opção escolhida, tabela "Consultar"): poço cinza com ícone de informação, nunca borda de campo.
- **Problema**: embaixo do controle, `stop`, ícone + palavras.
- **Ritmo**: rótulo → controle 8 px; pergunta → pergunta 24 px; seção → seção 40 px, com a linha embaixo do título da seção. Linhas repetidas (ponto, linha de grupo) ficam num poço cinza com os campos brancos dentro; lista vazia, borda tracejada.
- **Versão do modelo em uso ou arquivada** (Fluxo e Escopo): nunca o editor desativado; `FlowReadOnly` mostra etapas → seções → itens → assinaturas como texto (sem botões, seletores nem ×), e o Escopo lista os tipos escolhidos em linhas simples.
- **Só leitura** (etapa concluída, vez de outra pessoa, sem servidor): nunca um campo desativado nem caixa; rótulo `type-label` cinza sobre o valor em `type-body` (`FormAnswersView`), em duas colunas a partir de `@xl`; verificação, linhas repetidas, anexos e texto longo ocupam a linha inteira; verificação lista as linhas com divisória e a resposta à direita.
- **Valores escolhidos** (`PickList`: tipos do Escopo, cargos, pessoas): um poço cinza com divisórias e "×" por linha, sem contorno de campo; só o botão de busca abaixo acrescenta. Assinaturas condicionais não exigidas, quando são duas ou mais na etapa, viram uma linha cinza ("4 assinaturas não exigidas · só para Classe 4, Classe 3, Classe 2 ou Classe 1") que abre a lista.

Um mesmo componente preenche a PT e o Testar (`StageCard` + `FormFill`). Tipos: Texto, Marcação, Verificação (tocar de novo desfaz a resposta), Número (digitação natural: "18" é 18, vírgula ou ponto separa as casas, no máximo as casas do item, recusa com mensagem abaixo do campo; milhar e casas fixas só ao sair do campo; unidade ao lado, "Permitido: …"), Horário (hh:mm[:ss], botão "Agora"), Data (digitada e mostrada dd/mm/aaaa, ou escolhida no calendário; botão "Hoje"; guardada AAAA-MM-DD), Documento (formato opcional, anexo, validade dd/mm/aaaa), Pessoa (do cadastro, filtro por cargo, elegibilidade), Pontos de isolamento e Grupo repetível (linhas com "+ Ponto"/"+ Linha"), Aviso, Foto/vídeo/arquivo. Valor fora da faixa, documento vencido, "Energia zero verificada: Não" ou uma opção de marcação que impede ("Classe: “Classe 5” impede a etapa") travam a etapa no tom `stop`, com o motivo junto do item; a resposta é salva mesmo assim. Verificação com respostas de uma lista mostra os itens da lista como botões (ex.: "SIM" · "N.A."), no lugar de Sim/Não/N/A. Etapa concluída: marcador verde preenchido com ✓. Etapa deixada sem assinatura porque a área está sendo devolvida (PT expirada ou suspensa sem Retomada): selo cinza "Não feita". Sem servidor, as respostas ficam só leitura (nada salva; só Parar registra); o Testar do modelo continua preenchível, porque não salva nada. Horário ou data pela metade (ou inexistente, 30/02) fica só no campo, com o motivo abaixo em `stop`, e nunca substitui a resposta salva; esvaziar o campo limpa a resposta. Texto (resposta, justificativa, "Outro", pontos de isolamento) e, no editor, rótulos, títulos, nomes de etapa e significados são salvos ao sair do campo ou 1,5 s depois de parar de digitar: um registro por resposta, não por tecla. Foto, vídeo e arquivo: a resposta guarda só a referência ao anexo da PT; "Remover" tira o arquivo da resposta, o anexo continua na PT. Tipo de arquivo que o item não aceita é recusado com aviso junto do botão.

### Modelos
A página do modelo mostra, acima das versões, **Retenção da trilha** (seleção: PET, PT de trabalho, Cadastro; mínimo de 5 anos). "Nova versão" copia a versão com etapas e assinaturas novas; os itens do formulário mantêm a identidade. No Fluxo, escolher "Pessoa" numa assinatura só grava quando a pessoa é escolhida; "Obrigatória só quando" só grava depois de escolhida ao menos uma resposta. Assinatura sem cargo ou sem significado fica no rascunho e impede só a ativação. Uma assinatura pode aceitar **vários cargos** (qualquer um assina): o Fluxo os escolhe numa lista de seleção ("+ Cargo", linhas removíveis) e as telas os juntam com "ou" ("Gerente industrial, Gerente de manutenção ou Gerente da área"). No editor, cada opção digitada de uma marcação tem a chave "Impede a etapa"; numa marcação de lista, "Opções que impedem a etapa" escolhe os itens. A verificação escolhe "Itens de uma lista" e a lista; cada linha tem, por item, "impede a etapa" e "exige justificativa" (nunca os dois). **Construção do Fluxo.** O nome da etapa é `type-title` 18/600 (campo embutido). Cada etapa (cartão) tem duas áreas separadas por uma linha, cada uma com título `type-subtitle` e ícone: **Preencher** (prancheta; "N seções · N itens"; "+ Seção" à direita) e **Assinar** (caneta; "N assinaturas", "em paralelo"; "+ Assinatura"). Cada seção e cada assinatura é um bloco marcado por uma **régua à esquerda** (2 px, `foreground/25`), sem caixa: a seção abre com "Seção N · N itens" (`type-label`), depois o título editável (16/600) e suas ações (+ Item, subir, descer, remover). Cada item mostra o **ícone do tipo** num quadradinho (mapa único `KINDS` em `FormEditor`, o mesmo do menu "+ Item" e das colunas do grupo), o rótulo e uma linha meta "Tipo · detalhes · obrigatório/opcional" (unidade, casas e faixa no Número; lista na Marcação); abaixo, só quando houver, sinais com ícone: "Impede a etapa", "Mostrar quando Pergunta = A ou B", "Origem · p. N". No celular, subir/descer/remover do item ficam dentro do item aberto (botões com nome). A assinatura lê numa linha "Assina: A, B ou C · 2 assinaturas · obrigatória só quando …". O Escopo da versão tem **Janela de trabalho** › "Prazo máximo da janela" (número + Horas/Dias; vazio = sem prazo), lido como "até 3 dias" / "até 12 horas", e **Equipamento** › chave "Prende o equipamento" com uma linha `type-meta` ("Desligado: esta PT pode existir junto com outra PT aberta no mesmo equipamento, por exemplo a desabilitação de um intertravamento."); em versão em uso ou arquivada vira texto ("Não prende o equipamento" + a mesma ideia em `type-meta`). No detalhe da PT, o fato **Modelo** ganha a linha `type-meta` "Não prende o equipamento" quando a versão não prende.

### Assinatura condicional
Assinatura obrigatória só sob uma condição, quando as respostas não a exigem, não espera ninguém: aparece em cinza (`text-muted-foreground`, ícone de menos) como "Não exigida · só para Classe 4" (a condição que a exigiria), sem lista de quem pode assinar. Exigida pela resposta: "· exigida por uma resposta". Vale na PT, no painel e no Testar (`slotNeed` em `core/form.ts`).

A versão do modelo tem uma quarta aba, **JSON**: prévia do pacote `ptw.modelo/1` da versão (`exportarModelo`), gerada na hora (acompanha o rascunho), em bloco monoespaçado somente leitura com rolagem só dentro do bloco. "Copiar" e "Baixar" (`<modelo>-v<n>.ptw-modelo.json`) aparecem com permissão de exportação, pedem motivo e leem o pacote da API, que registra o ato; ficam bloqueados sem servidor. "Importar JSON…" aparece com permissão para modelos e abre a importação, que aceita arquivo ou texto colado. A linha de resumo traz tamanho, etapas, itens, assinaturas e "Pacote válido" (ou a lista de problemas em `stop`). O menu da página do modelo tem "Importar nova versão de JSON" para quem pode editar.

### Origem (importação)
Elemento vindo de um pacote importado mostra "Origem · p. N", que abre o trecho literal do documento (e o texto original quando o formulário é de outro idioma). A versão importada leva o selo âmbar "Sugerida pela importação" até ser ativada; depois de ativada, o Fluxo (somente leitura) continua mostrando "Origem · p. N" em cada etapa, assinatura e item, discreto e fechado. Nada é criado antes da lista completa e da confirmação com os totais.

### Auditoria
Situação da cadeia no topo ("Cadeia íntegra · N eventos" em `done`, ou o primeiro evento quebrado em `stop`). Grupos: Alterações, Acessos, Sessão e sistema, Negadas; abre em Alterações + Negadas. Negadas em `stop`, com a mensagem da regra como frase (o código PTW fica em Dados). Os eventos guardam a linha crua do banco; a tela lê com `components/audit/reader.ts`: chave de item vira o rótulo do formulário, rascunho se chama "Rascunho de <autor>" (número só depois de Enviar), e embaixo do evento vai só o que mudou e o título ainda não diz, em palavras (resposta formatada pelo tipo do item; anexo numa linha "Foto: foto.jpg"; estado nunca repete o título). Detalhe: Evento (o alvo da PT é link para ela) · Alterações (as mesmas linhas) · Dados (todos os campos, com rótulos humanos: ids por nome, medidas, hashes curtos, código da ação) · Integridade. Nenhum uuid aparece na interface. O Histórico da PT lê da mesma trilha, com o mesmo leitor, e termina com "Acessos: N · Ver na auditoria".

### Bloqueio por equipamento
Uma PT não pode ser aberta em equipamento que está com outra PT aberta. A interface mostra o motivo no tom `stop`: cadeado com `aria-label` no Quadro, bloco "Envio bloqueado: equipamento com outra PT aberta" com as PTs que seguram o equipamento em Minha área, e botões desativados com `aria-describedby` apontando o porquê.

### Entrada e sessão
Antes da sessão, a tela usa `Page` + `Narrow`: título "Entrar no PTW" e ação "Entrar". Os modos vêm do servidor. Quando a entrada por senha está disponível, mostra "Login" e "Senha", com preenchimento automático próprio de credenciais e senha oculta; não expõe detalhes do diretório. A senha sai do campo após cada tentativa. Quando a entrada de demonstração está habilitada, lista contas reais em "Pessoa" e informa "Entrada para demonstração, sem senha. As alterações ficam gravadas para a pessoa escolhida." Com os dois modos disponíveis, login/senha abre primeiro e "Entrar para demonstração" alterna o formulário. O cabeçalho mostra a pessoa atual; seu menu permite sair e só oferece troca sem senha quando habilitada pelo servidor. Não há seletor de cenário, restauração de exemplo, relógio editável ou queda simulada. Carregamento e falha são explícitos; a tela de trabalho só abre após o cadastro e Minha área chegarem. Falha de conexão preserva o motivo e oferece "Tentar novamente"; credencial recusada mantém o formulário para corrigir a entrada.

As permissões administrativas vêm da sessão: `cadastro` oferece escritas de cadastros, `modelos` oferece edição/importação/ativação de modelos, `auditoria` mostra o menu e a tela de Auditoria e `exportacao` oferece as exportações. Leitura de cadastros, modelos, histórico da PT e anexos continua disponível para trabalhar. Ação não permitida é omitida; conteúdo permanece legível, sem editor desativado. Essas permissões não alteram cargos nem elegibilidade para assinar. Sessão encerrada retorna à entrada e limpa pessoa e permissões. Interações reais de ponteiro/teclado informam atividade ao servidor no máximo uma vez por minuto; relógio, consultas automáticas e sincronização não prolongam a sessão.

### Criar e editar PT
"Nova PT" é a ação primária de Minha área e do Quadro. **Ativos da Nova PT (03/12/2026):** os ativos do local aparecem em árvore como em Gestão de Ativos (chevron para abrir, recuo por nível); o equipamento que "é parte de" outro fica sob ele e pode ser escolhido, pai ou filho. Só os tipos aceitos pelo modelo têm caixa ativa; um pai de outro tipo aparece desabilitado com "tipo não aceito pelo modelo" quando leva a um filho aceito. Abaixo, uma linha diz quantos ativos do local não aparecem e quais tipos o modelo aceita. A página reúne Modelo, Local, Serviço, janela, busca de Ativos e Equipe; os campos paralelos de início/fim ficam lado a lado a partir de `md`. "Criar rascunho" espera a resposta do servidor antes de abrir a PT. O rascunho próprio oferece edição e descarte com motivo. Escritas mostram "Salvando…", impedem repetição enquanto pendentes e preservam o formulário quando recusadas. A importação mostra a prévia devolvida pelo servidor e confirma exatamente aquela prévia, sem gerar uma lista nova ao confirmar.

### Rodapé de recursos (`ResourceFooter`)
Faixa fina no fim de toda tela, abaixo do `main` (borda superior de 1 px, mesmo recuo do `main`, conteúdo até 72rem encostado à esquerda), em `type-meta`, cinza, sem cartão. Mostra o que os contêineres usam e o máximo deles: por serviço (nome para pessoas + nome técnico entre parênteses), situação ("No ar", "Iniciando", "Parado", "Com falha"), RAM "usado de limite", CPU "% de N CPU" (percentual do limite) e disco (volumes do serviço); no total, "N de M no ar", a soma da RAM e da CPU, o tamanho dos volumes, "Tamanho do sistema" (imagens), "Disco do Docker: X livres de Y" e "Atualizado às HH:MM:SS". Desconhecido é "—". **Recolhido por padrão em toda largura:** só a linha de resumo ("Recursos · RAM … · CPU …"), um botão de 44 px que abre os detalhes; serviço parado ou com falha aparece na linha com ícone e palavra em `stop`. Aberto: `lg`+ tabela sem cartão (uma linha por serviço e o Total em 500); `md`–`lg` lista em duas colunas; celular lista em uma coluna. Cor só perto do limite: âmbar a partir de 80 %, vermelho a partir de 95 %, sempre com ícone e palavra ("perto do limite", "no limite"); dado com mais de 30 s vira "Desatualizado desde HH:MM:SS" em âmbar; "Com falha" em `stop`. Sem o arquivo do servidor: "Recursos · indisponível (monitor parado)"; no `vite` de desenvolvimento, o caminho é repassado ao Docker local e mostra a mesma telemetria real. Lê `/status.json` a cada 5 s, só com a aba visível.

## Do's and Don'ts

### Do:
- **Do** renderizar exatamente um `Page` por tela, 72rem, encostado à esquerda.
- **Do** escolher um dos modelos A–D antes de desenhar uma tela.
- **Do** usar alvos de 44 px abaixo de `md` (`h-11 md:h-9`, `size-11 md:size-9`).
- **Do** manter uma primária na cor de marca por região; destrutivo no `⋯` ou em contorno com texto vermelho.
- **Do** acompanhar todo tom de estado com ícone ou palavra (`StatusBadge`, `TONE_*`).
- **Do** usar os utilitários `type-*` e a grade de 4 px da tabela de ritmo.
- **Do** usar "Desfazer" para itens soltos e `ConfirmRemove` para coisas com conteúdo.
- **Do** manter o tamanho do modal fixo entre abas.
- **Do** usar o vocabulário: **Estado** só para PT, **Situação** para registros; **Devolver**; **Pessoa indicada**; **Elegível / não elegível**; **Remover**.
- **Do** mostrar o motivo de um bloqueio no tom `stop`, ao lado do controle bloqueado.
- **Do** revisar em 390 / 768 / 1024 / 1440 px.

### Don't:
- **Don't** centralizar a moldura da página, conteúdo estreito ou estados vazios.
- **Don't** colorir botões para "destacar"; vermelho é só para Parar e destrutivo.
- **Don't** usar cor sozinha para comunicar estado.
- **Don't** escrever "Trabalho liberado" fora de `EstadoAutorizacao`; só o núcleo decide quando o trabalho está liberado.
- **Don't** permitir abrir uma PT em equipamento que está com outra PT aberta.
- **Don't** usar a monoespaçada para títulos, nomes de serviço ou texto.
- **Don't** pôr cartão em volta de tabelas, listas ou árvores; nunca cartão dentro de cartão.
- **Don't** colocar abas e barra de ferramentas no mesmo nível, nem a contagem "N de M" fora da barra.
- **Don't** esconder ações de linha atrás do hover.
- **Don't** usar só "Voltar" no link de volta.
- **Don't** adicionar nota de simulação na interface nem pedir login digitado de novo para assinar (removidos por decisão do usuário).
- **Don't** criar rótulos‑sobrescritos em caixa alta acima de títulos (kickers); a hierarquia é h1/h2/h3.
- **Don't** introduzir tema escuro como padrão; o produto é claro.
- **Don't** criar nada a partir de um pacote importado sem mostrar antes a lista completa e pedir confirmação.
- **Don't** repetir em texto o que a interface já mostra (listas "Falta N: …", "Sua parte: …", rodapés explicativos); o motivo vai junto do controle.

## Base visual (2026-11-11)

- **Neutros com leve tom frio** (matiz 265): tinta `oklch(0.2 0.02 265)`, fundo do app `surface-canvas`, raio base 0,75rem. A ação preenchida continua em tinta escura; cor segue só para estado.
- **Casca:** o menu fica sobre o fundo do app e o conteúdo numa folha branca arredondada (`Sidebar variant="inset"`). Item ativo do menu: branco com sombra leve. Barra do topo fixa, translúcida, com o avatar (iniciais) da pessoa.
- **Entrada** (`LoginView.tsx`, arte em `LoginArt.tsx`): a partir de `lg`, dois painéis: formulário à esquerda (24rem, campos e botão de 44 px, título 28/32 em 600, rodapé com ponto de estado + "Servidor da planta · sem nuvem", vermelho quando o servidor não responde) e painel de marca escuro à direita, com um cartão de PT desenhado com divs (trilho de etapas, cadeia de assinaturas ligada por SHA-256, "Um equipamento, uma PT aberta"; só ilustração, sem dados reais), a promessa em 40/48 e três pontos de estado. Abaixo de `lg`, uma faixa escura compacta (marca + promessa) com a folha branca arredondada sobre ela. Entrada em fade + subida curta, desligada com `prefers-reduced-motion`.
- **Título de página:** 26/650, espaçamento −0,025em.
- **Tabelas:** cabeçalho em faixa cinza arredondada com texto cinza 13/500; linhas com 10 px de respiro e realce ao passar o mouse; "Nenhum resultado" com título e explicação.
- **Minha área:** cada coluna é um bloco arredondado sobre o fundo; coluna vazia mostra a mensagem numa caixa tracejada.
- **PT:** o título é o serviço; o número (ou "Rascunho, ainda sem número") vai numa etiqueta abaixo. Estado, ações e dados ficam num bloco arredondado. A etapa da vez é um cartão branco com contorno e halo azul (vermelho se bloqueada); etapas concluídas são cartões brancos; etapas que ainda não chegaram são linhas compactas, só com o nome, as seções e quem assina, sem "Aguardando assinatura".
- **Auditoria:** segue o modelo Lista como o Quadro e Ativos: tabela na largura toda, uma linha por evento (hora e nº juntos), grupos e filtros numa fileira só. O evento abre numa folha lateral à direita só quando é escolhido; nenhum evento vem aberto. O selo da cadeia não repete a contagem do título.
- **Folhas e diálogos:** fundo escurecido em tinta a 32 %, sem desfoque.
- **Busca rápida** (`shell/CommandPalette.tsx`): Ctrl/⌘+K em qualquer tela ou o botão "Buscar…" da barra do topo (com a tecla `Ctrl K` a partir de `md`; só o ícone, 44 px, no celular). Painel `rounded-2xl` sobre o fundo de tinta; no celular, folha de largura total descendo do topo. Sem texto: Recentes (PTs abertas nesta sessão, só em memória), Ir para (as telas que o menu mostra, Auditoria só com o acesso) e Ações (Nova PT). Digitando: PTs e Ativos (consultados no servidor, com pausa de 250 ms), Locais, Pessoas e Modelos, até 5 por grupo, com o estado da PT em `StatusBadge` e o trecho achado sublinhado. "Buscando…", "Nada encontrado" e "Sem servidor" são linhas de texto; a navegação continua sem servidor.
- **Marcas do produto (2026-11-11):** trilho de etapas no topo da PT (`work/StageRail.tsx`) e em miniatura nos cartões (`signal/MiniRail.tsx`); medidor de janela com o tempo que resta (`signal/WindowMeter.tsx`) no bloco "Trabalho liberado" e no cartão "Em campo".
- **Texto:** a interface não explica o sistema. Sem slogans, sem frases de apoio que repetem o que a estrutura já mostra, sem termos técnicos de criptografia (usar "código de verificação" e "impressão digital"). A entrada é um cartão único centralizado: marca, alternador "Login e senha" | "Logar como" (lista de pessoas com busca; um clique entra, só com `PTW_DEV_LOGIN=1`) e a situação do servidor.
- **Histórico — substituída em tela pelo contrato SGI Forces de 23/11/2026; impressão preservada. Direção "Documento de engenharia" (2026-11-11):** folha branca sobre papel quente, tinta quase preta, cantos de 6 px, linhas finas em tinta. Rótulos e cabeçalhos de tabela em caixa alta pequena com espaçamento (`type-label`, `type-th`); tabela com régua de tinta em cima e embaixo do cabeçalho, sem faixa cinza. Utilitários em `index.css`: `doc-block`/`doc-cell` (bloco de legenda, como o de um desenho técnico), `stamp` (carimbo) e `stamp-in`.
- **PT como documento:** título = serviço; sob régua dupla, o número em mono e "Permissão de trabalho · Revisão N"; dados da PT num bloco de legenda. Assinatura feita = carimbo verde "ASSINADO" com nome, hora e revisão; a assinatura recém-feita cai animada.
- **Rubrica (SPEC 038, substitui o "segurar para assinar", removido):** no diálogo Assinar, a seção "Sua assinatura" (`signature/SignatureChooser.tsx`) oferece usar a cadastrada (miniatura em cartão branco), rabiscar (`signature/SignaturePad.tsx`, quadro branco com linha de base tracejada, Desfazer e Limpar em contorno) ou escrever o nome (fonte Dancing Script embutida). O botão do ato é um clique, desativado com o motivo enquanto a rubrica não vale (texto em âmbar). A imagem gravada é tinta escura (`#111827`) em fundo transparente, até 600 × 200; em qualquer tema é mostrada sobre cartão branco.
- **Parar:** no celular, barra fixa no rodapé da PT em campo ("Parar o trabalho", 56 px). PT parada: faixa vermelha cheia "Trabalho parado" no topo da página, com motivo e hora.
- **Histórico da PT:** linha do tempo por dia (hora em mono, ícone, texto, quem), negados em vermelho com a palavra; "Revisões" continua em tabela.
- **Tela de parede** (`#parede`; desde a SPEC 016 sem botão em Solicitações de PT, só pelo endereço): escura, para TV; relógio, contagens, "Trabalho parado" em vermelho, "Em campo" com o tempo que resta em figuras grandes, "Aguardando"; só leitura, atualiza a cada 20 s.
- **Histórico — apresentação em tela substituída em 23/11/2026. Documento em todo o app (2026-11-11):** `PageHeader` desenha a régua dupla sob o título de toda página; `PropertyList` é um bloco de legenda (`doc-block`, células rótulo-sobre-valor, 2 colunas a partir de `sm`). Diálogos: moldura em tinta, título 18/600, rodapé com linha de tinta. Parar: barra vermelha de 6 px no topo e título em caixa alta vermelha.
- **Fluxo do modelo:** trilho horizontal de etapas (Etapa N, nome, itens · assinaturas; a escolhida em tinta cheia; "+" entre as etapas onde dá para inserir) e **uma etapa aberta por vez** abaixo. No celular o trilho rola de lado.
- **Nova PT:** a partir de `xl`, uma folha de prévia ao lado do formulário (carimbo "Rascunho", serviço, bloco de legenda com modelo, local, ativos e janela, e as etapas numeradas do modelo), preenchida enquanto a pessoa escolhe.
- **Desabilitados agora** (`#desabilitados`, menu Trabalho; 2026-11-11): PTs abertas de versões que **não prendem o equipamento** (desabilitação de intertravamento / dispositivo de segurança). Bloco de legenda com três contagens e três grupos: "Desabilitados agora" (ativa sem parada; barra vermelha, medidor da janela, "Prazo vencido: reabilite" quando a janela acabou), "A reabilitar" (suspensa, entregue, expirada ou ativa com parada; âmbar) e "Aguardando aprovação" (em análise, devolvida, emitida; cinza). Cada linha: serviço, número e ativos; o que foi pedido (até três respostas de escolha única ou texto curto, na ordem do formulário); estado e próximo; janela. Três colunas a partir de `xl`, uma coluna abaixo. Só leitura; a linha abre a PT. A tela de parede ganhou a contagem "Desabilitados".
- **Ícone do tipo em todo lugar (2026-11-11):** onde um ativo ou local é citado fora do Cadastro (Quadro, Minha área, dados da PT, Desabilitados agora, tela de parede, Nova PT, relações do ativo, vínculo de ativo ao local, Testar do modelo, busca rápida), o ícone do tipo vem antes do código ou nome: use `<AssetIcon id>` / `<LocationIcon id>` de `components/shell/TypeIcon.tsx` (16 px, cinza, decorativo). Na Minha área o ícone substitui as palavras "Local" e "Ativo". O catálogo tem 80 ícones em cinco grupos (Locais, Elétrica, Mecânica e processo, Instrumentos e automação, Segurança e veículos), em `registry/typeIcons.ts`; o seletor em Tipos mostra os grupos e rola. Ícone novo: chave + rótulo num grupo de `typeIcons.ts` e o desenho em `TypeIcon.tsx`; chave nunca é renomeada (fica no banco).

## Tema da planta (2026-11-11)

A aparência padrão é a do produto. Uma planta pode trocar **nome, sigla, logotipo largo, símbolo quadrado, três cores (marca, fundo, tinta) e a fonte** por um `tema.json` na pasta `ptw-server/tema/`, servida em `/tema/`, sem reconstruir nada (`sh ptw-server/tema.sh <pasta>`; regras em `ptw-server/tema/README.md`).

- Regra e conferência em `core/brand.ts` (com teste); carregamento em `data/brand.ts` (`loadBrand` antes da primeira pintura, `useBrand()`); marca em `shell/BrandMark.tsx` (`BrandMark`: símbolo ou letras; `BrandLogo`: logotipo largo).
- O tema escreve variáveis CSS na raiz: `--primary`, `--ring`, `--foreground`, `--surface-canvas`, `--sidebar`, `--app-font` e os cinzas (`--surface-well`, `--surface-fixed`, `--muted`, `--secondary`, `--accent`, `--border`, `--muted-foreground`), que saem do fundo misturado com a tinta para a página inteira ter o tom do papel da planta.
- **As cores de estado nunca mudam** (`--st-*`, vermelho de Parar): são sinal de segurança.
- Cor que não lê é recusada e o padrão fica: tinta 7:1 sobre branco e sobre o fundo; texto branco ou tinta 4,5:1 sobre a marca. O motivo aparece no console (`tema.json: …`).
- Ao escrever tela nova: nunca cor ou fonte literal para marca, fundo ou cinza; use os tokens (`bg-primary`, `bg-muted`, `border`, `text-muted-foreground`, `font-sans`), senão o tema não alcança a tela.
- Tema de cliente (logotipo, fonte) fica em `clientes/<cliente>/tema/`, fora do git; `ptw-server/tema-exemplos/floresta` é o exemplo fictício.

## Imprimir (2026-11-11)

A PT impressa **não é a tela**: é um formulário de papel próprio (`work/PermitSheet.tsx` + `work/SheetItem.tsx`, estilos `.sheet-*` em `index.css`, medidas em pt e mm), escondido na tela e o único conteúdo no papel.

- **Imprimir** (botão do cabeçalho da PT): a folha preenchida. **Imprimir em branco** (menu "⋯"): a mesma folha vazia, para preencher à mão no campo.
- Estrutura: cabeçalho (marca da planta, "Permissão de trabalho", número, revisão, QR que abre a PT no sistema) → quadro de identificação (serviço, local, ativos, janela, estado na impressão, solicitante, modelo, equipe) → cada etapa numa faixa preta numerada, com as perguntas como campos e as assinaturas como quadros → rodapé.
- Campos: linha para resposta curta, caixa para texto longo, caixas de marcar com X na opção escolhida (as outras opções continuam na folha, como no papel), verificação em tabela com uma coluna por resposta, tabelas com linhas vazias para pontos de isolamento e grupos. Sem resposta, o campo fica vazio para escrever.
- Assinatura: assinada no sistema mostra nome, data, hora e revisão; pendente (ou folha em branco) mostra as linhas Nome, Assinatura, Data e hora. Assinatura condicional não pedida nesta PT não sai na folha preenchida.
- Em todas as páginas, na margem: número da PT, quem imprimiu e quando, e "Página N de M". No fim: "Cópia impressa. O estado válido é o do sistema." (em branco: "Só a PT no sistema autoriza o trabalho.").
- Preto sobre branco, legível em impressora monocromática; a cor da marca aparece só no fio do cabeçalho. Nada de cor de estado no papel: o estado vai por extenso.
- Qualquer outra tela impressa pelo navegador sai sem menu, barra do topo e rodapé de recursos.
- Tipo de item novo no formulário: acrescente o campo em `SheetItem.tsx` (o `switch` não compila sem ele).

## Controles NR-10 na PT

O painel lateral mostra a base normativa e o turno explícito. Revalidar abre diálogo com três horários locais, justificativa e três confirmações inicialmente desmarcadas. O ato aguarda confirmação do servidor e deixa a PT aguardando novo aceite. A impressão identifica a última revalidação e seu responsável; o formulário original permanece visível.


## Integração SGI Forces — primeiro lote (23/11/2026)

Specs validadas: `fabrica/specs/integracao-sgi-forces/visual-navegacao.md` e aditivo `menu-lateral-por-perfil.md` (SGI-16). Uma aplicação/sessão com menu lateral único, sem toggle. Operação reúne Minha área/Quadro/Desabilitados; Cadastros, Configuração e Governança e sistema aparecem conforme grants. Referências de leitura sem grant de gestão ficam em Consultas, sem duplicar destinos. Auditoria exige seu grant; exportação não concede gestão. Hashes e QR preservados.

Sidebar branca de 256 px, cabeçalho mínimo 64 px. Abaixo de 1024 px usa drawer com Escape, foco contido e fechamento após navegar; os mesmos destinos autorizados do desktop dentro do drawer, sem seletor de área. Conteúdo de 72rem alinhado à esquerda. Cards com 12–16 px de raio, campos/botões com 8–10 px, bordas suaves e sombra discreta. Cabeçalhos deixam de usar régua dupla. PropertyList e painéis usam divisórias suaves em tela; PermitSheet mantém seu desenho de impressão independente.

Minha área exibe três contagens do mesmo cache do quadro pessoal, sem novas consultas: Sua vez, Aguardando e Em campo. Toque leva ao grupo; no celular o resumo ocupa uma linha compacta para manter as ações próximas. Com servidor indisponível, mostra traço em vez de contagem confirmada. Quadro/cadastros usam filtros e tabela em um painel branco, preservando paginação e filtros reais. Nova PT recebe apenas a moldura visual neste lote; seu assistente funcional depende de SGI-03.

Login conserva os modos anunciados pelo servidor, erros, inatividade e autenticação reais. Tema da planta e fontes empacotadas preservados; sem SSO, sino ou seletor de planta fictícios. `workspace.css` contém apenas apresentação em tela, independente da folha impressa.


## Navegação SGI-16 (23/11/2026)

> Substituída em parte pela revisão de UI/UX (SPEC 022, abaixo): grupos, Identidade visual e breadcrumb.

Extensão SGI-11A/07/08: `Identidade visual` em Configuração (`modelos`), `Grupos SGI` e `Perfis de acesso` na seção Acesso (SPEC 002; Grupos só com `cadastro`, Perfis em Consultas para quem não o tem) e `Delegações` em Governança para consulta própria (gestão só `cadastro`). As telas usam Page/PageHeader, estados de erro/carregamento e confirmação do servidor. Identidade tem prévia local, paletas, PNG e restauração confirmada; grupos têm editor de membros; delegações mostram representação e vigência, criam e revogam por formulário. Assinatura, histórico visual e folha impressa identificam o representado preservando o ator real. A cor do estado da PT não é personalizada pelo editor.

`core/navigation.ts` é a política única de destinos: Operação sempre disponível à conta autenticada; Ativos em Cadastros com `cadastro`; Usuários (`#pessoas`, SPEC 007) em Acesso com `cadastro`; Modelos em Configuração com `modelos`; Catálogos (tipos e listas, SPEC 005) em Configuração com `cadastro`; Auditoria em Governança e sistema com `auditoria`. Cada referência sem grant de gestão permanece em Consultas, conforme sua leitura já autorizada. Nenhum grupo vazio, duplicação ou link para módulo não implementado.

Sidebar, busca Ctrl+K e breadcrumbs usam a mesma classificação; a busca identifica o grupo de cada destino. A rota consulta a mesma política de leitura, além da autorização efetiva do servidor. Se houver perda de leitura enquanto uma tela está aberta, a pessoa volta à Minha área com aviso. Nenhum estado de área é salvo no navegador. Drawer mantém foco contido, Escape e retorno ao botão; mudar de tela o fecha.


## SGI Forces Design System (24/11/2026)

O app segue o **SGI Forces Design System v2.0** (`FORCE-SGI/PTW-digital-design-system.html`). Tokens em `src/index.css` (`:root`), superfícies em `src/workspace.css`.

| SGI | Token no app | Valor |
|---|---|---|
| Primária (indigo-600) / hover / ativa suave | `--primary` / `--primary-hover` / `--primary-soft` | `#4f46e5` / `#4338ca` / `#eef2ff` |
| Foco (`ring-color`) | `--ring` | `#6366f1` |
| Texto principal / secundário / muted | `--foreground` / `--secondary-foreground` / `--muted-foreground` | slate-900 / slate-700 / slate-500 (nunca slate-400 em texto, P2) |
| Superfícies página · cartão · recuada | `--surface-canvas` · `--card` · `--surface-well` | slate-50 · branco · slate-100 |
| Bordas sutil/padrão/forte | `--border` / `--border-strong` (`--input`) | slate-200 / slate-300 |
| Perigo | `--destructive` / `--destructive-text` | red-600 / red-700 |
| Navy da marca | `--brand-navy` | `#0a2540` (fundo do login) |
| Raio | `--radius` = 8px → `rounded-md` 6px (botões, campos), `rounded-lg` 8px (cartões), `rounded-full` (badges, avatares) | |
| Sombra | `--shadow-elev-2` = shadow-sm (cartão), `-3` = shadow-lg (menus), `-4` = modal `0 24px 60px rgb(0 0 0/.3)` | |
| Fonte | `--font-sans` / `--font-mono` = pilhas do sistema | |

**Cor de estado.** Continua fora do tema e usa as semânticas SGI (par sólida + suave): `ok` green (`#f0fdf4`/`#15803d`/`#16a34a`), `pending` blue/info (`#eff6ff`/`#1d4ed8`/`#2563eb`), `attention` amber (`#fffbeb`/`#92400e`/`#f59e0b`), `stop` red (`#fef2f2`/`#b91c1c`/`#dc2626`), `neutral` slate (`#f1f5f9`/`#475569`/`#94a3b8`). Todos os textos ≥ 4,5:1 sobre a superfície. "Sua vez / em andamento" fica em azul (info), não na primária, para não mudar de cor quando a planta troca o template.

**Componentes.**
- Botão: `rounded-md`, peso 600. Primário indigo; `outline` = secundário SGI (branco, borda slate-300, texto slate-700); `stop` = perigo sólido (hover red-700); `destructive` = contorno vermelho; `ghost` para "Limpar".
- `StatusBadge` e `Badge`: pílula (`rounded-full`), 12px/600, superfície suave + texto da cor.
- Cartão (`Card`, `.app-list-panel`): branco, borda slate-200, raio 8px, shadow-sm, padding 20px.
- Tabela: cabeçalho em caixa alta 11px sobre slate-50, borda fina; linha selecionada `#eff6ff`.
- Abas: sublinhadas (`TabsList` padrão `variant="line"`), ativa em primária. `variant="default"` mantém o segmentado onde for preciso.
- Seleção em grupos de opção (Sim/Não, chips, segmentado): primária suave com borda e texto indigo (antes: preenchido em tinta).
- Números de etapa/nível: círculo indigo com número branco.
- Menu lateral: branco, grupos em caixa alta, item ativo em primária suave com ícone e texto indigo-700, contagem em pílula indigo.
- Avatar de iniciais: círculo na primária.
- Diálogo: raio 12px, sombra de modal, rodapé slate-50 com borda fina; ação destrutiva à direita.
- Marca: quadrado na primária, raio 10px, cadeado aberto branco (símbolo da planta, se houver, substitui; uma sigla diferente de "PT" aparece no lugar do cadeado).
- Login (SPEC 010, login do Backoffice do protótipo SGI): fundo navy → primária com a ilustração industrial do protótipo (`src/assets/login-bg.webp`, cinza, ≈55 KB, `background-blend-mode: luminosity`, então acompanha o template da Identidade visual); cartão branco central (raio 16px, sombra `0 24px 70px rgb(7 20 50/.45)`), logo + nome + subtítulo "Gestão de permissões de trabalho", botão primário "Entrar" de 48 px com ícone, em largura total; linha de segurança "Cada entrada abre uma sessão auditada pelo servidor"; domínio no rodapé e "Servidor sem resposta" só quando o servidor não responde. Sem seletor de idioma (fica para o futuro).

**Tema da planta (Identidade visual).** O editor oferece os templates do design system — Indigo (padrão do sistema) e os quatro da Axians: Azul `#1068eb`, Verde `#0a7a50`, Vermelho `#d81e1e`, Preto `#2a2a2a` — sem edição livre de cor. Foi usada a cor da escala aplicada (`themeRamps --primary`); no Verde vale o degrau 700, porque `#0e8e5e` não chega a 4,5:1 com texto branco nem escuro. O tema muda marca, fundo e tinta; os neutros (bordas, poços, texto secundário) ficam sempre na escala slate (`core/brand.ts · brandVars`). `tema.json` antigo com `fundo`/`tinta` próprios continua aceito. Prévia ao vivo: barra do sistema, tela de login e elementos da interface.

**Fora do escopo desta adoção (decisão consciente).**
- Ícones: o SGI usa Material Design Icons; o app mantém `lucide-react` (traço equivalente). Trocar a biblioteca exige mexer em ~130 pontos e fica para uma etapa própria.
- Modo escuro (`.dark`) não existe no SGI e ficou como estava.
- A PT impressa (`PermitSheet`) segue preto no branco; só a régua do cabeçalho usa a primária.
- Pendências do próprio design system (P1, P5, P12, P17, P18…) não foram decididas aqui; onde foi preciso escolher, a escolha está registrada acima.

## Gestão de Ativos (SGI Forces · UC-BACK-01, 24/11/2026)

Locais e ativos são cadastrados numa tela só (`#ativos`, componente `registry/AssetManagement`), no padrão do Backoffice do SGI Forces. "Locais" e "Ativos" deixaram de ser itens do menu; `#locais` abre esta tela.

**Cadeia.** Planta → Área → Equipamento → Equipamento aninhado. O botão primário do cabeçalho cria o próximo nível do que está selecionado: nada ou planta → "Nova área" (com planta selecionada), área → "Novo equipamento", equipamento → "Equip. aninhado". "Nova planta" fica sempre como botão secundário. O modelo é o que o PTW já tinha: planta e área são locais (tipos com `systemKey` `planta`/`area`, criados na primeira planta se faltarem), equipamento é ativo numa área, aninhado é ativo "é parte de" outro (a mesma relação da trava de equipamento). A ficha SGI fica em `attrs` (`core/assetAttrs.ts`).

**Layout.** Duas colunas a partir de `lg`: árvore à esquerda (cartão com busca "Buscar por nome, código ou TAG" no topo, até 25rem, fixa ao rolar) e detalhe à direita; abaixo de `lg`, uma sobre a outra.

**Árvore.** Linha de 36px (44px no toque), recuo de 1,9rem por nível, chevron para abrir/fechar (para a direita fechado, para baixo aberto), ícone e cor por nível — planta `FactoryIcon` na primária, área `MapPinIcon` em teal (`--kind-area`), equipamento `CogIcon` em âmbar (`--kind-equip`) — e contador em pílula cinza à direita (planta: áreas; área: equipamentos; equipamento: aninhados). Dispositivo de proteção mostra o escudo âmbar. Selecionado: fundo `primary-soft`, texto indigo-700 600. Inativo: texto cinza. Plantas ativas antes das inativas. A busca mantém os ancestrais do que achou; no servidor ela inclui EQUNR e TPLNR.

**Detalhe.** Cartão com cabeçalho: migalhas (Gestão de Ativos › planta › área › equipamento pai), tile de 44px com o ícone do nível, nome em 20/600, linha mono "Nível · código" (EQUNR no equipamento), à direita a pílula de estado (● ativa/ativo), "Editar" (contorno) e "Desativar" (contorno verde, como o SGI) ou "Reativar"; desativar pede confirmação e tem Desfazer. Corpo: grade de duas colunas com rótulo em caixa alta 11/600 e valor; códigos SAP em mono; datas em dd/mm/aaaa. Equipamento ainda tem "É dispositivo de proteção" (bloco âmbar com tipo, princípio, bypass, sistema, classe de risco e protegidos) e "PTs abertas neste equipamento". Um link leva à página completa antiga (`#ativo/<id>`, `#local/<id>`: relações, pessoas com cargo, histórico).

**Formulários.** Diálogo largo (`FormDialog wide`), duas colunas, rótulo acima e ajuda `[SAP] …` abaixo; data com máscara própria dd/mm/aaaa e calendário (`DateInput`, nunca o campo nativo, P19). Equipamento: planta e área obrigatórias (no aninhado vêm do nó pai, travadas), código/TAG, nome, tipo, ficha SAP, chave "É dispositivo de proteção?" que abre o bloco de proteção, e "Equipamento ativo".

**Ajustes da SPEC 004 (25/11/2026).**
- **Campos SAP fora da tela:** os campos SAP não aparecem nos formulários nem no detalhe.
  - Planta: WERKS, IWERK, BUKRS, REGIO.
  - Área: TPLNR, BEBER, KOSTL.
  - Equipamento: EQUNR, TPLNR/FLOC, EQTYP, INVNR, KOSTL, IWERK, INGRP, ANSDT, MATNR.
  - Os valores ficam guardados em `attrs` (`SAP_HIDDEN` em `core/assetAttrs.ts`), são preservados ao editar e continuam valendo na busca e na importação.
- **O que cada formulário mostra:**
  - Planta: Nome, Código, Fuso horário, Localização, Ativa.
  - Área: Planta, Nome, Código, **Tipo** e Ativa. O Tipo usa os tipos de local menos o de planta, com padrão "Área". Abaixo dele, a linha "N modelos de PT aceitam <tipo>" ou o aviso de que nenhum aceita, porque o escopo do modelo é por tipo de local.
  - Equipamento: Planta, Área, Nome, Código/TAG, Tipo, Fabricante, Modelo, Nº de série, Status operacional, proteção, Ativo.
- **Planta preenchida:** a Planta do Novo equipamento é sempre a raiz da área selecionada.
- **Equip. aninhado:** abre com "Equipamento pai" (ícone do tipo, código · nome, só leitura) na primeira linha, e Planta e Área bloqueadas ("Herdada do equipamento pai").
- **Detalhe da área:** mostra o Tipo.


## Delegações (SGI Forces · Aprovação › Delegações, 24/11/2026)

- Cabeçalho "Delegações" com subtítulo "Transferência temporária de poderes de aprovação"; ação primária "Nova delegação".
- Cartão com barra de filtros (Todos os status / Ativa / Agendada / Expirada / Revogada, "Período de … até …" em dd/mm/aaaa, Limpar, contador "n de m") e tabela: Delegante (avatar índigo) → Delegado (avatar navy), Período "10 jan 2024 — 20 jan 2024", Escopo (planta; segunda linha "Todas as aprovações" ou "Só: <aprovação>"), Motivo, Status em pílula (ativa verde, agendada índigo, expirada cinza, revogada vermelha) e Ações (ícone vermelho de revogar). No celular a tabela vira lista de cartões.
- Modal Nova delegação em duas colunas: Delegante, Delegado, Início, Fim, Escopo (planta), Aprovação (só quando o delegante tem mais de uma) e Observação. Datas em dias: início hoje = agora; fim inclusivo; até 7 dias corridos.
- Diferenças do SGI, para manter as regras do PTW: o delegado precisa ter o cargo da aprovação no escopo (o SGI aceita qualquer usuário); só aparecem como delegantes os aprovadores nominais de aprovação delegável; a delegação não é apagada, é revogada com motivo e preserva as assinaturas já feitas.
- **SPEC 003 (26/11/2026):** a delegação **agendada** tem "Editar" (lápis, contorno) ao lado de Revogar, no modal "Editar delegação" (o mesmo da criação, preenchido e todo editável, inclusive o delegante; subtítulo "Agendada · começa em dd/mm/aaaa"; "Salvar alterações"). Ativa só revoga. A coluna **Ações** só aparece quando alguma linha mostrada (depois dos filtros) tem ação; sem o papel de cadastro, nunca. No calendário do Início, dias passados bloqueados; no Fim, só do início até início + 6 dias, com o intervalo em índigo suave.


## Dashboard (SPEC 001, 24/11/2026)

Substitui as telas "Minha área" e "Desabilitados agora" (as seções acima descrevem o conteúdo que foi para os painéis). Spec: `specs/001-dashboard.md`.

- `#dashboard` é a tela inicial. O menu Operação tem Dashboard (número de "Sua vez") e Solicitações de PT. As rotas antigas são apelidos: `#minha-area`→`#dashboard`, `#minha-area/pts`→`#dashboard/pts` (rola até Aguardando), `#minha-area/eu`→`#dashboard/eu` (Seus cargos e conta), `#desabilitados`→`#dashboard/protecoes`.
- Cabeçalho: ícone em quadrado índigo suave, "Dashboard", subtítulo "Visão geral das operações e Permissões de Trabalho", "Nova PT" e "⋯ Seus cargos e conta". Avisos (servidor, bloqueios de cargo, cargos vencendo) acima dos painéis.
- Painéis em cartão com cabeçalho próprio (ícone, h2, linha suave). A partir de `lg`: Desabilitados agora (2/3) à esquerda e Minha Área (1/3) à direita. Abaixo de `lg`: uma coluna com Minha Área primeiro; no tablet os três blocos lado a lado; no celular "Em campo" primeiro.
- Desabilitados agora: três contadores (vermelho, âmbar, índigo) com ↗ que abre e rola até o grupo; "Detalhamento das proteções" com três grupos recolhíveis (contador em pílula, todos abertos ao entrar, estado vazio em caixa cinza com ícone).
- Minha Área: Sua vez (azul), Aguardando (cinza), Em campo (verde), cada um com número grande, frase e até 3 cartões (2 no tablet). ↗ e "Ver todas (n)" abrem o bloco expandido `#dashboard/<bloco>` (todos os cartões, "Mostrar mais" de 30 em 30, "← Dashboard"). Sem servidor, os números mostram "—" em cinza e Parar continua ativo.

### Grupos e Perfis de acesso (SPEC 002, 25/11/2026)

- **Grupos SGI** (`#grupos`, `#grupos/<id>`; menu Acesso, breadcrumb "Acesso › Grupos SGI"): fiel ao protótipo SGI. Lista à esquerda (21 rem, fixa ao rolar a partir de `lg`): cabeçalho "GRUPOS (N)" com o filtro Ativos/Inativos/Todos, cada linha com ícone em quadrado `brand-navy`, nome, "N membro(s)" e o perfil numa pílula em caixa alta com borda (cor fixa por perfil: âmbar, azul, verde ou índigo; o nome sempre escrito). Detalhe à direita: nome (20/600) + pílulas de perfil, "Editar grupo" e "Desativar"/"Reativar" (pequenos; borda `stop`/`ok` sólida), descrição, plantas pelo código (PNO, PSU) em pílula índigo suave com o nome no title, **Permissões concedidas** (pílulas com chave) e **Membros** com "+ Adicionar membro" e ✕ por linha (confirmação). Abaixo de `lg`, lista → detalhe com "← Grupos". Grupo que concede permissão que a pessoa não tem fica só leitura, com a frase do motivo.
- **Modal do grupo:** Nome, Perfis (PickList só com perfis que a pessoa pode conceder; os outros listados com o que falta), Plantas, Descrição, Ativo (ao editar) e a prévia "Membros deste grupo passam a ter".
- **Perfis de acesso** (`#perfis`, `#perfis/<id>`): mesmo molde (sem pílula na lista; no detalhe, a pílula do perfil ao lado do nome). O breadcrumb mostra a seção do menu a partir de `md`. Detalhe: permissões com o que cada uma libera, e "Usado por N grupos · N pessoas" com links. O modal mostra as 4 permissões como caixas com descrição; as que a pessoa não tem ficam desabilitadas. Tirar permissão ou desativar perfil em uso mostra o aviso `attention` de quantas pessoas perdem acesso.
- **Pessoa:** seção "Permissões de acesso" com a origem de cada permissão (diretório ou grupo · perfil, com links). As do diretório só aparecem para a própria sessão.
- O menu acompanha as permissões: a cada navegação, ao focar a janela e a cada 20 s (`session.refreshGrants`).

### Campo de data com calendário (SPEC 003, 26/11/2026)

- **Toda data do sistema usa `DateInput`** (`components/registry/DateInput.tsx`), inclusive as telas futuras: nunca `<input type="date">` nem outro seletor.
- Campo `dd/mm/aaaa` (largura 10 rem) com o ícone de calendário dentro, à direita (botão de 44 px no celular, 36 px a partir de `md`, nome "Abrir calendário de <rótulo>"), e "Hoje" ao lado quando a tela passa `today`. Alt+↓ no campo também abre.
- O calendário (`components/ui/calendar.tsx`, shadcn Calendar sobre react-day-picker) abre em popover alinhado ao campo, em português ("Novembro 2026", semana de domingo):
  - dia escolhido em índigo cheio e hoje (da unidade) com anel índigo;
  - dias fora de `min`/`max` riscados e desabilitados;
  - `rangeFrom` pinta o intervalo em índigo suave;
  - dias de 44 px no celular e 36 px a partir de `md`.
- Escolher um dia preenche e fecha; Esc fecha sem mudar; setas, PageUp/PageDown e Enter navegam. A digitação, as mensagens de data incompleta e o "Hoje" continuam como antes.

### Catálogos (SPEC 005, 25/11/2026)

Tipos e Listas viram uma tela só: **Configuração › Catálogos** (`#catalogos`). Para quem não tem Gestão de cadastros, ela fica em Consultas, só leitura. `#tipos` e `#listas` são apelidos. Banco e API não mudaram: `type_def` e `option_list`/`option_item` continuam separados. **Relações não aparece na tela (SPEC 024):** a família `relationKinds` continua no banco e nas regras ("é parte de" define o aninhamento e a trava de equipamento) e as relações entre equipamentos continuam sendo escolhidas na Gestão de Ativos, mas o catálogo não é listado nem aberto; `#catalogos/relacoes` cai em Tipos de local.

- **Layout:** duas colunas, no molde de Grupos SGI.
  - **À esquerda:**
    - "Buscar catálogo": filtra só pelo nome do catálogo, sem acento (SPEC 006);
    - **TIPOS:** Tipos de local, Tipos de ativo, Cargos e Relações, em quadrado navy;
    - **LISTAS DE OPÇÕES:** uma linha por lista, em quadrado índigo suave, com "+ Nova lista";
    - a contagem de itens ativos em pílula.
  - **À direita:** o catálogo, com cabeçalho (ícone, título 20/600, para que serve e uso), filtro Ativos/Inativos e os itens.
- **Padrão de item:** igual em todos os catálogos (`Catalogs/shared.tsx` › `ItemRow`).
  - Mídia: ícone escolhível nos tipos de local/ativo, ícone fixo nos cargos e relações, nº e subir/descer nas listas.
  - Nome editável no campo, salvo ao parar de digitar.
  - Uso em palavras.
  - Chave **Ativo** com pílula Ativo/Inativo.
  - Lixeira, só nos tipos sem uso.
  - Item inativo aparece riscado.
- **Regras por grupo:**
  - **Tipos:** ordem alfabética. Os do sistema (Planta, Área, "é parte de") têm cadeado e só podem ser renomeados. Remover tem "Desfazer".
  - **Listas:** a ordem é a das perguntas, com subir/descer. Itens nunca são removidos. A lista tem "Renomear" e "Remover", este só sem uso e com confirmação.
- **Uso dos tipos de ativo:** com o servidor, vem de `GET /assets?typeId=` (um total por tipo), porque a lista de ativos não fica em memória.
- **Busca de itens (SPEC 006):** "Buscar item" fica logo após o filtro Ativos/Inativos e busca só no catálogo aberto, sem acento, combinada com o filtro. ✕ ou Esc limpa; trocar de catálogo limpa. O status mostra "N de M itens". Durante a busca, subir/descer ficam travados ("Limpe a busca para reordenar"); item novo fora do filtro avisa por toast.
- **Aviso em tooltip (SPEC 006):** as regras do catálogo ficam num ⓘ ao lado da busca (`InfoTip`, componente do shell em `components/shell/InfoTip.tsx` desde a SPEC 027, usado também nas etapas obrigatórias do Fluxo), aberto por hover do mouse, foco do teclado ou toque; Esc fecha. Listas: "Itens não são removidos…"; Tipos: em uso só desativa, cadeado só renomeia.
- **Celular:** lista de catálogos → itens, com "← Catálogos".
- **Busca Ctrl+K:** "tipos", "listas" e "cargos" também acham Catálogos.

### Usuários (SPEC 007, 25/11/2026)

A tela **Pessoas** vira **Acesso › Usuários**, no formato da tela Usuários do protótipo SGI. A chave da rota continua `pessoas`; `#usuarios` é apelido. Quem não tem cadastro a vê em Consultas, só leitura. O conceito de acesso não muda: perfis só vêm de grupos (SPEC 002) e cargos ficam na pessoa.

- **Tabela** (`Users/UsersView.tsx`):
  - **Ativo:** chave; desativada nas pessoas do AD ("Situação vem do AD").
  - **Usuário:** avatar, nome e empresa.
  - **Login:** o login, ou "sem login".
  - **Plantas:** pílulas de código; somam as plantas dos grupos ativos e a raiz do local de cada cargo.
  - **Perfis:** pílulas dos perfis ativos dos grupos ativos.
  - **Cargos:** os nomes; o vencido aparece em âmbar.
  - **Ações:** "Editar acesso".
  - Abaixo de lg, plantas, perfis e cargos vão para baixo do nome. Filtros: planta (select) e situação (Todos/Ativos/Inativos/Sem login). O nome abre a página da pessoa.
- **Modal "Acesso do usuário"** (`Users/AccessDialog.tsx`):
  - **Grupos:** pílulas clicáveis (`aria-pressed`) com o perfil do grupo.
    - Travado, com cadeado e motivo, quando o perfil dá o que quem edita não tem.
    - Grupo inativo só aparece se a pessoa ainda está nele.
    - Sem login, não há grupos.
  - **"Com isso, terá":** perfis, permissões e plantas do conjunto escolhido, ao vivo.
  - **Cargos:** lista com ✕ e linha de inclusão (cargo, local, válido até), sem outro modal.
  - Nada grava antes de "Salvar alterações". Esc ou ✕ com mudança pede "Descartar?".
- **Gravação:** `PUT /people/{id}/access-assignments`.
  - Envia só os grupos cuja participação mudou, cada um com a revisão lida, mais os cargos se mudaram. If-Match é a revisão da pessoa.
  - Uma transação: tudo ou nada, com auditoria por membro e por cargo.
  - Na memória (sem API), só os cargos.
- **Chave Ativo:** confirma ("Desativar «Nome»? … O histórico é preservado.") e não tira a pessoa dos grupos.
- **Regras puras:** `core/userAccess.ts` (`userAccess`, `accessOfGroups`, `groupLocked`, `membershipChanges`).

### Rascunho salvo sozinho (SPEC 014, 26/11/2026)

- **Nova PT e Editar rascunho** salvam sem botão: o rascunho nasce quando há **modelo, local e serviço** (o que o banco exige) e, daí em diante, cada alteração (local, serviço, janela, ativos, equipe) é gravada depois da espera configurada sem nova digitação, ao sair da tela e, com algo pendente, ao fechar a aba (o navegador pergunta).
- **Espera:** `PTW_DRAFT_AUTOSAVE_SECONDS` (1 a 60; padrão 5), lida do `.env`, entregue ao app por `GET /health` (`draftAutosaveSeconds`) e usada em `useSim().draftAutosaveMs`.
- **Indicador** na linha de meta do título (`role="status"`): "Escolha o modelo/o local/o serviço para o rascunho começar a ser salvo", "Alterações pendentes…", "Salvando…", "Salvo às 14:03"; erro, falta de servidor e janela inválida em tom de bloqueio. Textos em `core/draftSave.ts` (`saveLabel`).
- **Sair** sem nada salvo e com algo digitado, ou com falha ao salvar, abre "Sair sem salvar?" (Continuar preenchendo / Sair sem salvar). Janela inválida não é gravada: o último valor válido fica no servidor.
- **Botão:** "Salvar e continuar" (leva à PT) ou "Salvar e voltar" (edição). Depois do primeiro salvamento o endereço vira `#nova-pt/<id>`; abrir esse endereço (recarregar, link) abre a PT em rascunho.
- **Privacidade:** o rascunho (sem número) é só do solicitante em toda leitura por id (PT, histórico, abertura, anexos): para as outras pessoas, 404 "PT não encontrada". Quadro, contagens e Minha área já escondiam. A Auditoria continua mostrando os eventos a quem tem a permissão.
- **Achar:** segmento **"Meus rascunhos"** no Solicitações de PT (`#solicitacoes/rascunhos`) e a linha "Você tem N rascunhos em preenchimento. Continuar preenchendo" no Dashboard.
- **Excluir rascunho** (menu da PT): confirma sem texto livre e usa o descarte existente (rascunho → cancelada, nada é apagado; motivo fixo "Rascunho excluído pelo solicitante"). "Editar rascunho" no menu de um rascunho se chama "Continuar editando".

### Só quem é elegível aparece (SPEC 015, 26/11/2026)

- **Uma regra, um filtro:** `eligiblePeople` (`core/eligibility.ts`) devolve exatamente quem `personIneligible` (espelho de `ptw.person_ineligible`) aceita: cadastro ativo (nem inativo nem em revisão), conta ativa e no prazo se tiver login, e, com cargo pedido, o cargo válido hoje com escopo que cubra o local. Contato sem login participa; só assinar exige login. Equipe e campo "Pessoa" usam a mesma função.
- **Equipe (Nova PT / Editar rascunho):** por cargo do modelo, só elegíveis para aquele cargo **no local escolhido**. Sem local, o campo fica desabilitado ("Escolha o local primeiro"). Vale para toda PT, elétrica ou não.
- **Campo "Pessoa" do formulário:** só elegíveis, com ou sem "Deve estar elegível hoje" (sem cargo no item: cadastro e conta; com cargo: como a equipe, no local da PT). No Testar não há local, então o escopo não é conferido.
- **Orientação:** sob cada seletor, "Aparecem só pessoas com o cargo X válido hoje para Local, cadastro ativo e conta em dia." Lista vazia: "Ninguém atende aos critérios. Peça ao administrador para conferir o cargo, a validade e o escopo." Quem fica de fora não é listado com nome.
- **Quem deixou de ser elegível depois** continua na lista, em vermelho com o motivo e "Troque esta pessoa". Na Nova PT isso bloqueia o botão e o salvamento automático (o servidor fica com o último valor válido).
- **API:** `createPermit`, `updatePermit` (equipe ou local) e `submitPermit` recusam com 422 `PTW08` "Equipe: Nome não elegível (motivo)" (`assertTeamEligible`, usa `ptw.person_ineligible`; sem mudança de banco). No modo memória, o Enviar recusa igual (`teamIneligible`).

### Local da solicitação em lista que desce (SPEC 017, 27/11/2026)

- **Referência:** a tela "Nova solicitação" do protótipo SGI Front-Office: busca no alto e, sem busca, uma lista que desce **Planta › Área**, com "N equip." em cada linha, "‹ nome" para subir e, depois de escolher, um cartão com o caminho e "Trocar". É o componente `PlacePicker` (`components/work/PlacePicker.tsx`), no lugar do seletor plano de Local.
- **Só entra o que serve:** local com ao menos um **ativo ativo de tipo aceito pelo modelo**, do local ou de qualquer descendente (`assetCountsByLocation` em memória; `GET /locations/with-assets` no servidor, uma consulta, sem teto de locais). Escolhe-se **área** (nível abaixo da planta) de **tipo de local aceito pelo modelo**; a planta e tipos não aceitos só aparecem como caminho até um local escolhível, e sem caminho nenhum, somem. Nenhum local serve: "Nenhum local tem ativos ativos aceitos por este modelo. Cadastre ou ative ativos em Gestão de Ativos."
- **Busca:** por nome, código, planta ou nome de ativo (EQUNR, tag, nome, só ativos ativos do modelo). Escolher um **ativo** no resultado escolhe o local dele e já marca o ativo. Escolhido o local, a lista de **Ativos** logo abaixo mostra os dele.
- **Regras puras:** `core/locationPicker.ts` (`choosable`, `browseRows`, `reachablePlaces`, `searchPlaces`, `placeOfAsset`, `placeProblem`).
- **Rascunho cujo local deixou de servir** (os ativos saíram ou foram desativados): na edição, o cartão fica vermelho com "Este local não tem mais ativos ativos aceitos por este modelo. Escolha outro local." e o botão fica desabilitado; na página da PT (Rascunho e Devolvida), "Enviar/Reenviar" fica bloqueado com a mesma frase (`placeProblem` em `planSign`). O servidor **não** recusa (decisão: só a tela).

### Obrigatório e etapa inicial da solicitação (SPEC 018, 27/11/2026)

- **Obrigatório:** asterisco vermelho depois do rótulo (`components/ui/required.tsx`) em Modelo, Local, Serviço, Início e Fim da Nova PT e nos itens `required` do formulário da PT (`FillItem`); o texto "opcional" saiu dessas telas (e a frase " · opcional" das assinaturas). A legenda "* Campo obrigatório" fica no rodapé fixo da Nova PT, ao lado dos botões, e no fim da aba Formulário. A tela não pinta de erro antes da tentativa; o asterisco basta. Os cadastros e o editor de modelos mantêm o que têm (ficam para outra spec).
- **Nova PT / Editar rascunho:** quatro blocos numerados em cartões separados (`FormSection`): 1 O serviço (Modelo, Serviço), 2 Local e ativos, 3 Janela de execução, 4 Equipe (só quando o modelo tem cargos). Rodapé fixo com **Cancelar** (o nome fica; o rascunho continua salvo pela SPEC 014), a legenda e "Salvar e continuar". Sem a seta de voltar: a migalha do topo e o menu lateral levam a Solicitações de PT.
- **Página da PT:** sem seta de voltar. A trilha ganhou o passo **1 · Dados da solicitação**, que reflete o estado real (concluído: a PT já tem seus dados); as etapas do modelo seguem com seu estado de sempre, numeradas a partir de 2. Clicar nele rola até o cartão "Dados da solicitação" (`RequestDataCard`) no alto da aba Formulário: serviço, local, janela, equipe, o estado da PT e "Editar" quando é o solicitante e a PT está em Rascunho ou Devolvida (abre a tela de edição atual; ao salvar volta à PT). Em outro estado diz "Já enviada: para mudar estes dados, a PT precisa ser devolvida." "Faltam N respostas" continua como estava.

### Etiquetas de situação no bloco de estado da PT (SPEC 008, 27/11/2026)

- A linha "Estado: X · Trabalho não liberado." virou uma fileira de **etiquetas** (`StateTag`, estilo Trello: retângulo de 6 px de canto, cor sólida, uma palavra em negrito), cada uma uma situação independente com **tooltip** que explica o que significa (passa o mouse ou foco do teclado). Quem escolhe as etiquetas é `core/permitTags.ts` (`permitTags`), com os textos dos tooltips.
- Etiquetas, nesta ordem: **o estado** (só quando o título do bloco diz outra coisa, como "Parada registrada", ou quando a PT está **Encerrada**), **Ciclo concluído** (só Encerrada, verde) e **Trabalho não liberado** (neutra escura, em todo estado em que o trabalho não está liberado agora, **menos Encerrada**: o ciclo acabou e ninguém pensaria em trabalhar). Sem servidor, só "Trabalho não liberado".
- O texto "Ciclo concluído." deixou de ser a linha de apoio da Encerrada; o bloco Encerrada mostra título e as duas etiquetas. O cartão da PT suspensa no Dashboard continua com seu texto.


## Tipos de trabalho (SPEC 012, 28/11/2026)

- Catálogo fixo novo em Catálogos › **Tipos de trabalho** (família `trabalho` de `ptw.type_def`, ícone capacete). Valores iniciais copiados da lista de opções "Tipos de trabalho" (que continua existindo como pergunta de formulário).
- Aba **Escopo** do modelo: seção "Tipos de trabalho" com seletor múltiplo; obrigatório ao menos um para ativar (verificação em `problems()`, como o tipo de ativo). Tabela `version_work_type`, congelada com a versão ativa.
- **Retenção da trilha** saiu da tela do modelo. Só escondido: coluna `template.retention_class`, campo da API e tabela `ptw.retention_class` continuam, sem uso.

## Leitura de QR Code do ativo (SPEC 019, 27/11/2026)

- Nova PT / Editar rascunho: botão **Ler QR Code do ativo** na seção Local e ativos; abre um painel com a câmera (traseira quando houver). Cada leitura adiciona o ativo e acompanha o local; o painel fica aberto até **Concluir**. Aviso de sucesso ou do motivo da recusa na região `status`.
- Sempre há saída sem câmera: campo "Ou digite o código", a lista e o seletor de local.
- Gestão de Ativos › detalhe do equipamento: seção **QR Code do ativo** (QR do código/TAG) e **Imprimir etiqueta** (`body[data-print="label"]` esconde o app e imprime só a etiqueta, `index.css`).
- Conteúdo do QR: o código do ativo. A leitura também aceita `…#ativo/<código>`; outros links e textos de várias linhas não são de ativo.
- Ao ler, o painel mostra o ativo (nome, código, tipo e local) para **confirmar** antes de entrar na PT: **Adicionar à PT** ou **Ler outro**. Com mais de um local aceito, a pessoa escolhe o local ali.
- **O ativo lido aparece sempre (SPEC 028).** O cartão abre com o rótulo "Ativo lido" (nome, código · tipo) também quando a PT recusa o ativo; a recusa vem no próprio cartão, abaixo de uma linha: ícone `CircleSlash` + "Não pode entrar nesta PT" em `stop` (borda do cartão `st-stop-border`), o motivo em `foreground` e, por tipo, "Aceita: …" (até 5 tipos) em `type-meta`. "Este ativo já está nesta PT" é neutro (ícone de informação). Só **Ler outro**; a câmera pausa enquanto o cartão está aberto. Sem ativo encontrado, uma linha em `stop` com o código ou o texto lido (até 40 caracteres). O leitor de tela ouve "Ativo lido: nome, código. Motivo". Aviso de câmera indisponível em `attention`.

## Verificação visual por foto (SPEC 020)

- **Item `verificacao_visual`**: três momentos no mesmo cartão (Foto → Análise → Conferência). A análise **sugere**; a pessoa decide. Nenhuma frase diz "aprovado", "seguro" ou "OK": o melhor resultado é **"Sem alerta visual"**, com a nota fixa "Apoio à conferência; não substitui a inspeção de quem assina".
- **Tons** (sempre pelos de `Status`, nunca cor solta): a conferir = atenção; confirmado que impede = impedimento; sem alerta, não procede e não verificável = neutro; falha do serviço = atenção, com saída ("Tentar de novo" ou "Seguir sem análise").
- **Foto:** botões de 44 px, uma ação por vez; a cópia para análise é reduzida no aparelho, o original é a evidência. Folha impressa mostra o resultado em palavras (`PRINT_WORD`), sem cor.
- **Módulo isolado** (`src/features/visual-analysis`): só o `index.ts` é importado pelo resto do app; rótulos, limites e políticas padrão vêm do catálogo do servidor, nunca do fornecedor.

## Revisão de UI/UX (SPEC 022, 01/12/2026)

Vale sobre as seções anteriores onde houver diferença.

- **Fundamentos:** fonte **Noto Sans**, embutida no app (`@fontsource-variable/noto-sans`; nunca de um site externo, a política de segurança só aceita fontes do próprio site). Uma planta com fonte própria no tema continua mandando (`--app-font`). Azul da marca `#1559cc` como padrão; `--primary-hover`, `--primary-soft`, `--primary-soft-foreground` e `--ring` derivam dele. Escala de raios 4/6/8/12/16 px; `type-subtitle` 18 px; `type-th` 11 px. Rolagem fina sem calha reservada.
- **Moldura:** `Page` fluido com largura máxima (`size` full 90rem ou narrow 60rem); `PageHeader` em faixa de largura total e com o **ícone da tela** (o mesmo do menu, `NAV.<tela>.icon`) em toda tela do menu.
- **Barra lateral** (`AppSidebar` sobre `ui/side-nav`): logo "Permit One" no topo (completo aberto, símbolo recolhido) e, abaixo, o **bloco da empresa**, que abre **Configurações da empresa** (`#empresa`, onde mora a Identidade visual; `#identidade` é apelido). Grupos na ordem Operação, **Configuração** (Ativos, Modelos, Catálogos, Integrações), **Acesso** (Grupos, Usuários, Perfis), Governança (Delegações, Auditoria). "Gestão de Ativos" passa a se chamar **Ativos**. No celular, a barra abre como folha.
- **Barra superior:** sem o nome da seção no breadcrumb (seção não é destino). Cada migalha trunca com reticências e mostra o nome inteiro em dica só quando corta; Modelos aprofunda até "Versão N" (`#modelos/<id>/<versão>`). Abaixo de `md` a trilha some e a seta de voltar do `PageHeader` cumpre o papel. Selo **"Demonstração"** quando os dados estão em memória ou a instalação deixa trocar de pessoa sem senha.
- **Entrada:** o cartão mostra a **marca da planta** (logotipo ou símbolo, nome do tema) e "Gestão de permissões de trabalho"; o produto ("Permit One", com o símbolo) assina discreto no rodapé do cartão, ao lado do endereço.
- **Tabelas (`DataTable` + `ListToolbar`):** filtros com "Todos", paginação sempre visível, a linha inteira abre o registro (chevron no hover, focável), `EmptyState` padrão.
- **Modelo:** a versão abre com faixa de resumo e abas; o Fluxo somente leitura é uma lista vertical por etapa; Testar mostra o progresso por etapa e o "Resumo (JSON)".
- **Novos primitivos `ui/`:** `chip`, `segmented`, `side-nav`, `search-field`, `progress`, `radio-group`, `permit-one-logo`. Catálogo vivo no Storybook (`npm run storybook`; `stories/`).
- **Idiomas:** os textos passam por `useT()` (`core/i18n`, pt-BR é a fonte; inglês cai no pt quando falta). O **seletor de idioma fica desligado** (`LANGUAGE_SWITCH = false`) até a tradução cobrir verificação visual, mensagens das regras do servidor e folha impressa; desligado, o app sempre abre em pt-BR. Texto novo de tela entra no dicionário, não solto no componente.
- **Identidade visual da empresa:** imagem de logo/símbolo é nome de arquivo do tema ou da API; endereço externo (`http(s)`, `//host`) nunca é usado. Imagem embutida (`data:image/…`) e asset empacotado (`/…`) só no modo demonstração.

## Status da PT (SPEC 025, 01/12/2026)

Rótulos do processo de cada cliente ("Aguardando EHS", "Bloqueio executado"), separados do **estado** da PT.

- **Catálogo:** Configuração › Catálogos › Tipos › **Status da PT** (`#catalogos/status-pt`, ícone de etiqueta). Cada status tem nome (até 80, único) e **cor** de uma paleta fixa de 8 (azul, índigo, violeta, ciano, âmbar, rosa, terracota, cinza). A paleta **não tem verde nem vermelho**, que são do estado e da liberação. Nomes de estado do sistema e da liberação são recusados ("Esse nome é de um estado do sistema; use um nome do seu processo"). Um status novo recebe a cor menos usada; a cor muda no círculo à esquerda da linha. Em uso: só desativa. Cliente novo começa com o catálogo vazio.
- **No modelo:** cada etapa do Fluxo ganha uma terceira área, **Status da PT** (depois de Preencher e Assinar), com duas listas: "Ao chegar nesta etapa" e "Ao concluir esta etapa", até 3 em cada. "+ Status" busca no catálogo; "Novo status…" cria (nome + cor) e já liga à etapa, inclusive para quem só tem a permissão de Modelos. Na versão em uso, a área vira texto.
- **Regra de exibição:** vale o "ao chegar" da etapa atual; sem ele, o "ao concluir" da última etapa concluída que tenha; sem nenhum, nada. Cancelada ou expirada: "Último status" em cinza. Sem servidor: não aparece. Nada é gravado na PT e nenhuma regra lê o status.
- **Chip:** contorno de 1 px e ponto de 8 px na cor do status, texto em `foreground` 13/500, cantos de 6 px, nunca preenchido (o selo de estado é preenchido). Leitor de tela: "Status do processo: …".
- **Onde aparece:** primeira linha da grade de dados da PT ("Status do processo", linha inteira); coluna **Status** em Solicitações a partir de `lg` (abaixo disso, sob o nome da PT) e filtro "Filtrar por status" (um por vez, com "Sem status"), só quando o catálogo tem algum; chips no cartão de Minha área; linha "Status do processo" na ficha impressa (vazia na impressão em branco); prévia no Testar do modelo. O bloco de estado continua o único lugar do estado.

# SPEC 020: Verificação visual de painéis elétricos na PT (provedor trocável; hoje InteliPerm Visão)

| | |
|---|---|
| Status | **Em execução (30/11/2026)** · decisões: o recomendado em todos os pontos (Hugo, 30/11) + princípio plug-and-play (5.10) |
| Autor | Claude (Cowork), a partir do requisito de Hugo Silva e do kit `kit-api-inteliperm-visao-v2.zip` |
| Data | 30/11/2026 |
| Onde aparece | Editor de formulário do modelo (novo tipo de item), preenchimento da PT (Formulário), assinatura, folha impressa, Auditoria, Configuração › Integrações (nova), API, servidor (rede e segredo) |

## 1. Resposta curta

1. **Não precisa de uma etapa nova.** Etapa, no PTW, é o degrau do fluxo de assinaturas (Solicitação, Emissão, Aceite no campo, Entrega, Aceite da área). A verificação é um **item do formulário**, como já são o anexo, a verificação Sim/Não e o isolamento: o autor do modelo a coloca na seção e na etapa que quiser (antes do trabalho na Emissão, depois dele no Aceite da área, ou nas duas). Modelo sem o item não muda em nada.
2. **O que a API devolve é apoio, não decisão.** São sete verificações por foto, com estados como `conferir` e `sem_alerta`, e o próprio fornecedor diz "para conferência humana". O desenho coloca uma pessoa sempre no final: ela **confirma ou descarta** cada ponto, e isso fica na trilha. A análise nunca assina, libera ou impede nada sozinha.
3. **Três obstáculos de arquitetura pesam mais que a tela:**
   - a API do Docker **não tem saída para a internet** (rede interna, de propósito), e o serviço é externo (Modal, EUA);
   - a **foto é evidência imutável** (hash, trilha de acesso) e vai para um terceiro: precisa de decisão de governança antes de ligar;
   - a análise **pode levar até 2,5 minutos**: a tela não pode travar esperando.
4. **A integração é da unidade, não do modelo.** Uma tela nova, Configuração › Integrações, liga e testa o serviço. Sem ela ligada, o item não pode ser adicionado a uma versão ativa e, se desligarem depois, a PT segue com "inspeção sem apoio da análise", justificada e registrada. O serviço fora do ar nunca para o trabalho em campo.
5. **Já temos tudo para a base:** captura de foto no celular, blob com SHA-256, anexo só-inclusão, trilha de acesso ao arquivo, editor de itens, bloqueio de etapa por item, impressão da folha, tons de status do design system. O que é novo: o tipo de item, o adaptador do fornecedor, duas tabelas (análise e conferência) e a tela de integração.

## 2. Como funciona hoje (conferido)

| Assunto | Hoje |
|---|---|
| Foto na PT | Item `anexo` (`accept: foto`, `min`): botão "Tirar foto" abre a câmera traseira; o arquivo vira `blob` (SHA-256) e `attachment` (somente inclusão, miniatura gerada no aparelho). A resposta guarda só os ids |
| Remover foto | Tira o id da **resposta**; o anexo nunca é apagado |
| Ver foto | `GET /attachments/{id}/content?mode=visto`: o acesso é registrado **antes** do primeiro byte |
| Tipos de item | `texto`, `marcacao`, `verificacao`, `aviso`, `anexo`, `numero`, `horario`, `documento`, `data`, `pessoa`, `isolamento`, `grupo`. O tipo mora no JSON do formulário; a validação está nas funções SQL de `40_formulario.sql` (conferir formulário, resposta, `permit_missing`, `permit_blocker`). **Não há enum de tipo de item**, então um tipo novo não pede o truque de duas etapas do enum |
| Completar / impedir a etapa | `permit_missing` (falta responder) e `permit_blocker` (resposta que impede, ex.: "Não" numa linha, número fora da faixa) bloqueiam a assinatura (`PTW16`). O editor expõe isso como "impede a etapa" |
| NR-10 | `form.electrical` (política elétrica por modelo: procedimento, APR, autorizações, sequência de isolamento e de reenergização) e `ElectricalPanel`. É controle documental, **não vê foto** |
| Editor de itens | `FormEditor/ItemEditor.tsx`, paleta e resumo em `shared.tsx` (`anexo`: "Foto, vídeo ou arquivo") |
| Pacote do modelo | `ptw.modelo/1` exporta/importa itens por tipo; um tipo novo precisa entrar no esquema do pacote |
| Rede do Docker | `interna`, `apiweb`: `internal: true`, sem rota para fora. Só o `ldap-gateway` sai, para um único destino fixo. A API é descrita no README como "sem rede de saída" |
| Segredos | Arquivos em `/run/secrets` (`db_api`, `s3_*`). Nunca variável de ambiente nem coluna de banco |
| Homologação | Vercel (container `Dockerfile.vercel`) + Supabase: a API é um processo de longa duração, mas a saída para a internet é a da Vercel |
| Trilha | `ptw.audit_*`, eventos nomeados (`acesso.anexo.visto`, `modelo.versao.escopo.incluido`…), tela Auditoria com `look.ts` |
| Design system | Tons `ok / pending / attention / stop / neutral` (`TONE_BADGE`, `TONE_BLOCK`), cartões com `rounded-lg border`, alvos de toque 44 px (`min-h-11 md:min-h-9`), `type-body / type-meta / type-heading`, asterisco vermelho de obrigatório (SPEC 018), caixas de diálogo e `status` com `aria-live` |

## 3. O que a API do fornecedor entrega (e o que não entrega)

Fonte: `guia-api-inteliperm.html`, `inteliperm-openapi.json` (v2, `painel-2.1.0`).

| Item | Conteúdo |
|---|---|
| Chamada | `POST /v2/analises` (multipart, campo `foto`; `descrever=true` opcional) e `GET /v2/readyz`. Autenticação `Authorization: Bearer <token>` |
| Foto aceita | JPEG, PNG ou WebP **estáticos**, até **10 MiB** e **24 megapixels** |
| Tempo | Guia manda esperar até 120–150 s (240 s com descrição). Descrição que não conclui volta como `estado_descricao: indisponivel`, com as sete verificações |
| Resultado | `avaliacoes` (7) e `achados` (as que pedem conferência), `pedir_nova_foto` (independente dos achados), `descricao_visual`, `analise_id`, `modelo`, `versao_modelo` |
| Verificações (`tipo`) | `componentes_expostos`, `bloqueio_visivel`, `sinais_dano_termico`, `area_sem_isolamento`, `protecao_arco`, `objeto_no_painel`, `agua_no_painel` |
| Estados | `conferir`, `sem_alerta`, `nao_se_aplica`, `nao_verificavel`, `informativo` |
| Por avaliação | `pontuacao` (0–100 ou nulo), `classe_visual` (ex.: `exposto`, `fechado`, `sem_dano`, `sem_pessoa`), `segunda_leitura` (`alerta` ou nulo) |
| **Não entrega** | Caixa ou ponto na imagem (não dá para desenhar o achado sobre a foto), lista completa de `classe_visual`, significado exato de `pontuacao`, política de retenção das fotos |
| Observações do guia | "Bloqueio" aparece como **observação visual**; `segunda_leitura: alerta` **não muda** o estado `conferir`; é preciso combinar com o responsável do piloto **quais fotos reais podem ser enviadas** |
| Curiosidade do exemplo | Um item pode vir `conferir` com `pontuacao: 10` e `classe_visual: sem_dano`. Por isso a tela decide pelo **estado**, não pela pontuação |

## 4. Princípios do desenho

1. **Pessoa no comando.** A análise sugere; quem preenche e quem assina decidem. Nenhuma frase da tela diz "aprovado", "seguro" ou "OK". O melhor resultado se chama **"Sem alerta visual"** e vem com a nota fixa "Apoio à conferência; não substitui a inspeção de quem assina".
2. **Opcional por modelo, ligada por unidade.** Dois níveis: o autor escolhe onde entra; o administrador decide se a unidade usa o serviço.
3. **O serviço fora do ar não para a obra.** Toda falha tem saída: tentar de novo ou seguir sem análise com justificativa registrada.
4. **A evidência não muda.** A foto original, a resposta bruta do fornecedor e cada conferência humana ficam gravadas e imutáveis. Refazer a foto cria outra análise; a anterior continua na trilha.
5. **O segredo fica no servidor.** O navegador nunca vê o token nem fala com o fornecedor.
6. **Mobile primeiro.** Quem fotografa o painel está em pé, com luvas e sol na tela: botões de 44 px ou mais, uma ação por vez, resultado legível sem rolar muito.
7. **Extensível.** Hoje só existe "Painel elétrico". O item guarda o **tipo de análise** (`painel_eletrico`) e o servidor tem um registro de análises, para entrar a próxima (ex.: EPI, andaime) sem refazer tela, banco ou contrato.
8. **Plug-and-play.** O app não conhece o fornecedor. Trocar o provedor é mexer só no servidor (5.10).

## 5. Proposta

### 5.1 No modelo de PT: um novo tipo de item

No editor de formulário (qualquer seção, de qualquer etapa), **Adicionar item › Verificação visual de painel** (ícone `ScanEyeIcon`). O item é um irmão do `anexo`, com estas opções:

| Campo | Padrão | Notas |
|---|---|---|
| Título | "Verificação visual do painel" | Texto que a pessoa vê |
| Instrução ao fotógrafo | "Fotografe o painel inteiro, de frente, com boa luz." | Aparece antes da câmera |
| Tipo de análise | Painel elétrico | Único hoje; o campo já existe para o futuro |
| Fotos | mínimo 1, máximo 3 (1–5) | Ex.: "geral" e "interior" |
| Pedir descrição visual | Desligado | Liga `descrever=true` (mais lento, texto livre; ver decisão 8) |
| Obrigatório / "Mostrar quando" | Como os demais itens | `required` segue a regra de completude |
| **Quando houver ponto para conferir** | Tabela por verificação (abaixo) | Dentro de "Ajustes avançados" (fechado por padrão) |
| Permitir seguir sem análise | Ligado | Se desligado, serviço fora do ar **impede** a etapa (decisão 6) |

Tabela por verificação (padrão em negrito):

| Verificação | Só informar | **Exigir conferência** | Impedir se confirmado |
|---|---|---|---|
| Componentes expostos | | **●** | opção |
| Sinais de dano térmico | | **●** | opção |
| Objeto no painel | | **●** | opção |
| Água no painel | | **●** | opção |
| Área sem isolamento | | **●** | opção |
| Proteção contra arco (EPI) | | **●** | opção |
| Bloqueio visível | **●** | | |

- **Só informar:** aparece no resultado e na folha; ninguém precisa conferir.
- **Exigir conferência:** a pessoa confirma ou descarta (padrão para o que a API sinaliza como `conferir`).
- **Impedir se confirmado:** se a pessoa **confirmar** o ponto, a etapa fica impedida (mesma mecânica de "Não" numa linha), até haver nova foto sem o ponto confirmado. Descartar não impede.
- "Bloqueio visível" não tem as duas últimas colunas: o guia do fornecedor o trata como observação.

**Regras do editor:**
- Ativação da versão exige: tipo de análise válido, fotos mínimo ≤ máximo, e a integração da unidade **habilitada** (verificação na tela, como o tipo de ativo e o tipo de trabalho).
- Quando o escopo do modelo inclui o tipo de trabalho **Elétrico** (SPEC 012) e o formulário ainda não tem o item, o editor mostra uma sugestão discreta, que se pode dispensar: "Este modelo cobre trabalho elétrico. Quer incluir a verificação visual do painel?" (decisão 11).
- O item congela com a versão, como qualquer item. Exporta e importa no pacote do modelo (`ptw.modelo/1` ganha o tipo `verificacao_visual`).

### 5.2 Na unidade: Configuração › Integrações

Página nova, sob Configuração (ao lado de Modelos de PT, Catálogos e Identidade visual). Um cartão por integração; hoje um só.

```
Configuração › Integrações

┌ InteliPerm Visão · Painéis elétricos ───────────────────────────┐
│ Lê a foto de um painel elétrico e aponta o que merece conferência│
│ humana (componentes expostos, dano térmico, objeto, água…).      │
│                                                                  │
│ Situação      ● Ativa   (versão do modelo: painel-2.1.0)         │
│ Nesta unidade [ Habilitada  ◉ ]                                  │
│ Credencial    Configurada no servidor (não é exibida)            │
│ Último teste  hoje 14:02 · Pronta · 7 verificações               │
│ Uso no mês    42 análises                                        │
│                                                                  │
│ ⓘ As fotos analisadas são enviadas a um serviço externo.         │
│   Combine com a segurança da informação o que pode ser enviado.  │
│                                                                  │
│                         [ Testar conexão ]                        │
└──────────────────────────────────────────────────────────────────┘
```

- **Situação:** `Desabilitada`, `Sem credencial no servidor`, `Sem resposta` (último teste falhou), `Ativa`. Ponto de status com o mesmo vocabulário da lista de ativos (`StatusDot`).
- **Habilitar** pede confirmação com o aviso de envio externo (diálogo de uma frase + "Habilitar"); desabilitar não pede.
- **Testar conexão** chama `GET /v2/readyz` pelo servidor e mostra o resultado em `role="status"`.
- A **credencial nunca é exibida nem digitada na tela**: vem do segredo do servidor (5.7). A tela só diz se existe.
- Quem altera: permissão administrativa já existente de configuração (decisão 10). Toda mudança vira evento de auditoria.

### 5.3 No preenchimento: do clique à conferência

O item vive no Formulário da PT, na etapa em que o autor o colocou. Em três momentos.

**Momento 1: foto.** Cartão do item, no celular (360 px):

```
┌───────────────────────────────────────────────┐
│ Verificação visual do painel *                │
│ Fotografe o painel inteiro, de frente, com    │
│ boa luz.                                      │
│                                               │
│  ①Foto ── ②Análise ── ③Conferência            │
│                                               │
│ ┌───────────────────────────────────────────┐ │
│ │        📷  Tirar foto do painel           │ │  44 px, largura total
│ └───────────────────────────────────────────┘ │
│ Faltam 1 de 1 foto.                           │
└───────────────────────────────────────────────┘
```

- Botão principal usa o `CaptureButton` atual (câmera traseira no celular, seletor de arquivo no computador).
- Barra de três passos no topo do cartão, só visual (`aria-current` no passo atual). Em tela larga fica numa linha.

**Momento 2: análise.** Assim que a foto é gravada, a análise começa **sozinha** (decisão 7). A pessoa vê a miniatura e o estado:

```
┌ Foto 1 ───────────────────────────────────────┐
│ [miniatura 4:3]   Analisando a foto…          │
│                   ━━━━━━━━░░░░░░  pode levar  │
│                   até 2 minutos. Você pode    │
│                   continuar preenchendo.      │
│                   [ Trocar foto ]             │
└───────────────────────────────────────────────┘
```

- Barra **indeterminada** (não há porcentagem real). `role="status"`, `aria-live="polite"`.
- A página **não bloqueia**: dá para responder os outros itens e voltar. O estado vem do servidor, então sobrevive a recarregar a página, trocar de aparelho ou perder o sinal.
- Falha ou demora: o cartão troca para o estado de erro (5.6), nunca fica girando para sempre.

**Momento 3: resultado e conferência.** Resumo em uma linha e a lista das sete verificações, com **só as que pedem conferência abertas**:

```
┌ Foto 1 ───────────────────────────────────────┐
│ [miniatura]  2 pontos para conferir           │
│              5 sem alerta ou sem aplicação    │
│                                               │
│ ⚠ Componentes expostos          Conferir      │
│   Aparenta painel com componentes expostos.   │
│   [ Confirmar achado ]  [ Não procede ]       │
│                                               │
│ ⚠ Sinais de dano térmico        Conferir      │
│   [ Confirmar achado ]  [ Não procede ]       │
│                                               │
│ ▸ Ver as outras 5 verificações                │
│                                               │
│ ⓘ Apoio à conferência. Não substitui a        │
│   inspeção de quem assina.                    │
│                                               │
│ [ Tirar outra foto ]                          │
└───────────────────────────────────────────────┘
```

- **Confirmar achado:** registra "confirmado" com quem e quando. Se a verificação está em "Impedir se confirmado", aparece o aviso de etapa impedida (mesmo componente de bloqueio da tela da PT) com a saída: "Corrija e tire nova foto".
- **Não procede:** abre um campo curto obrigatório (mínimo 5 caracteres, "Por que não procede?") e registra "descartado". O motivo aparece na folha.
- A conferência pode ser **desfeita** (nova decisão). A anterior continua na trilha (só-inclusão).
- "Ver as outras 5": lista com estado e frase curta de cada uma, fechada por padrão.
- **`pedir_nova_foto`:** faixa de atenção no topo do cartão: "A análise sugere uma nova foto (imagem escura, cortada ou sem o painel inteiro)". Botão **Tirar nova foto** em destaque. A foto anterior fica marcada "não aproveitável"; o item só completa com uma foto sem essa sugestão (ou "Manter assim", com justificativa; decisão 5).
- **`nao_verificavel`:** "Não foi possível verificar nesta foto", com a dica de refotografar. Não exige conferência.
- **Descrição visual** (se ligada e concluída): bloco recolhível "Descrição da foto (gerada automaticamente)". Texto marcado como automático.
- **Várias fotos:** uma lista de cartões, um por foto; o resumo do item soma ("Foto 1: 2 para conferir · Foto 2: sem alerta").

**Tons e rótulos (design system):**

| Estado | Rótulo na tela | Tom | Ícone |
|---|---|---|---|
| `conferir` | Conferir | `attention` | `TriangleAlertIcon` |
| confirmado e "impedir" | Confirmado · impede a etapa | `stop` | `OctagonXIcon` |
| confirmado (sem impedir) | Confirmado | `attention` (cheio) | `CheckIcon` |
| descartado | Não procede | `neutral` | `XIcon` |
| `sem_alerta` | **Sem alerta visual** | `neutral` (**não** `ok`) | `EyeIcon` |
| `nao_se_aplica` | Não se aplica | `neutral`, esmaecido | `MinusIcon` |
| `nao_verificavel` | Não verificável | `pending` | `EyeOffIcon` |
| `informativo` | Observação | `neutral` | `InfoIcon` |

O verde (`ok`) **não é usado** nos resultados da análise: verde diz "pode seguir", e a análise não diz isso. O tom `stop` só aparece quando uma **pessoa** confirmou um ponto configurado como impeditivo.

**Dicionário de rótulos.** Os nomes e as frases **vêm do servidor** (registro de análises, 5.10), não do app: cada verificação e cada classe conhecida chega com texto em português já pronto; classe desconhecida chega como texto genérico ("Classe: <valor>"). Assim, trocar de provedor ou de versão do modelo nunca quebra nem exige mudar a tela.

### 5.4 O que a conferência muda na assinatura

| Situação do item | `permit_missing` (falta responder) | `permit_blocker` (impede) |
|---|---|---|
| Menos fotos que o mínimo | "Falta: <título>" | |
| Foto sem análise concluída (nem seguir sem análise registrado) | "Falta: <título>" | |
| Ponto "Exigir conferência" sem decisão | "Falta conferir: <verificação>" | |
| Foto com `pedir_nova_foto` sem outra foto aproveitável | "Falta: nova foto" | |
| Ponto "Impedir se confirmado" com decisão **confirmado** | | "<Verificação> confirmado: impede a etapa" |
| Seguir sem análise registrado | completa | |

A regra vale no banco (funções SQL de `40_formulario.sql`), como as demais; a tela só espelha. A foto que a pessoa **tirou da resposta** deixa de contar (a análise dela fica na trilha).

### 5.5 Quando o serviço falha

Estados da análise: `pendente` → `concluida` | `falhou`. Falha tem causa conhecida e mensagem própria:

| Causa | Mensagem | Saídas |
|---|---|---|
| Sem resposta / tempo esgotado | "A análise não respondeu." | Tentar de novo · Seguir sem análise |
| Serviço indisponível (5xx) | "O serviço de análise está indisponível." | Tentar de novo · Seguir sem análise |
| Foto recusada (formato, > 10 MiB, > 24 MP) | "A foto não pôde ser analisada (formato ou tamanho)." | Tirar outra foto · Seguir sem análise |
| Credencial inválida / integração desligada | "A análise automática não está disponível agora." | Seguir sem análise |
| Sem sinal no aparelho | O erro de conexão que o app já mostra; a foto só entra na PT quando gravar, e a análise começa depois | Tentar de novo |

- **Seguir sem análise:** diálogo com campo de justificativa (mínimo 10 caracteres) e a frase "A inspeção visual será registrada como feita sem apoio da análise automática." Gera evento de trilha e aparece na folha ("Inspeção sem análise automática: <motivo>").
- **Tentar de novo:** no máximo **3 análises por foto** (decisão 9), para limitar custo e abuso.
- Com "Permitir seguir sem análise" desligado no item, a única saída é tentar de novo; a etapa fica impedida enquanto o serviço estiver fora.

### 5.6 Ver depois: Formulário da PT, folha impressa e trilha

- **Formulário (somente leitura):** o mesmo cartão sem botões: foto, resumo, lista das sete verificações, e para cada ponto conferido: decisão, quem, quando e o motivo. Rodapé: "Análise automática: InteliPerm Visão · painel-2.1.0 · <analise_id> · <data e hora>".
- **Folha impressa (`PermitSheet`):** uma tabela compacta no bloco da etapa: `Verificação | Resultado automático | Conferência (Confirmado/Não procede, quem, motivo)`, a miniatura da foto e a linha de rastreio. Preto sobre branco, sem depender de cor (usa texto: "CONFERIR", "SEM ALERTA VISUAL").
- **Quadro e lista de PTs:** nada novo nesta spec. (Etiqueta "com ponto confirmado" na lista fica para depois, decisão 12.)
- **Auditoria:** eventos novos, todos com `permit_id`, `item_id` e o hash da foto:

| Evento | Quando | Dados |
|---|---|---|
| `anexo.analise.solicitada` | Pedido enviado ao serviço | fornecedor, hash e tamanho da imagem enviada, quem pediu |
| `anexo.analise.concluida` | Resposta recebida | `analise_id`, `versao_modelo`, resumo por estado |
| `anexo.analise.falhou` | Erro ou tempo esgotado | causa (sem token, sem foto) |
| `anexo.analise.conferida` | Confirmar ou descartar | verificação, decisão, motivo |
| `anexo.analise.dispensada` | "Seguir sem análise" | motivo |
| `config.integracao.alterada` | Habilitar/desabilitar | quem, valor anterior e novo |
| `config.integracao.testada` | Testar conexão | resultado |

  A tela de Auditoria ganha o rótulo e o ícone desses eventos em `look.ts`/`AuditView.tsx`, como foi feito para os eventos de escopo do modelo.

### 5.7 Arquitetura

**Fluxo:**

```
Navegador ──(foto)──▶ API ──▶ blob + attachment (já existe)
Navegador ──POST /permits/{id}/visual-analyses {attachmentId, itemId}──▶ API
     API: grava `visual_analysis` = pendente · responde 202 {id}
     Worker da API ──▶ [gateway de saída] ──▶ InteliPerm (Modal)
     Worker: valida a resposta · grava `concluida`/`falhou` · evento de trilha
Navegador ──GET /visual-analyses/{id} (a cada 3 s, só enquanto pendente)──▶ API
Navegador ──POST /visual-analyses/{id}/reviews {evaluationId, decision, note}──▶ API
```

1. **Adaptador de fornecedor no servidor.** `api/src/vision/`: interface `VisionProvider { analyze(imagem, mime, opções), ready() }`, o adaptador `inteliperm.ts` (envia multipart, **não segue redirecionamento**, valida a resposta contra o contrato, limita o tamanho lido) e um `fake.ts` para os testes. Um **registro de análises** (`painel_eletrico` → fornecedor, rótulos, estados e política padrão) em `core/visualAnalysis.ts`, espelhado para a API como já se faz com `core/` (`sync-shared.mjs`).
2. **Execução assíncrona.** O pedido grava `pendente` e responde na hora; um worker no processo da API faz a chamada longa (até 150 s; 240 s com descrição), com 1 nova tentativa para erro de rede, e grava o resultado. Uma varredura periódica (o `tickMs` que a API já tem) marca como `falhou` o que ficou `pendente` além de 5 minutos (API reiniciada no meio). Na Vercel a API também é um container de longa duração, então o mesmo worker serve nas duas instalações (confirmar o tempo máximo de requisição da conta, risco 4).
3. **Rede.** Hoje a API não sai para a internet, e isso é uma garantia do produto. A saída é um **repassador de HTTPS de destino fixo** (`visao-gateway`), no padrão do `ldap-gateway`: um contêiner novo, sem porta publicada, que só encaminha TCP/TLS para o host do fornecedor (porta 443), numa rede nova `visao` compartilhada só com a API. A API continua sem rota própria para fora. Na Vercel, a API chama direto (a rede é a da plataforma). (Decisão 2; alternativas: abrir a saída da API, que quebra a garantia, ou não oferecer no Docker local.)
4. **Segredo.** Token em arquivo `secrets/visao_token` montado em `/run/secrets/visao_token` (como `db_api`); na Vercel, variável de ambiente cifrada `PTW_VISAO_TOKEN`. URL do serviço em `PTW_VISAO_URL`. Nunca em banco, log, resposta da API ou navegador; o teste de conexão e os logs mascaram o cabeçalho `Authorization`. A integração só vale ligada se o segredo existir.
5. **Imagem enviada.** O fornecedor aceita JPEG/PNG/WebP até 10 MiB e 24 MP. A foto de celular moderno pode passar de 24 MP (câmeras de 48 e 50 MP) ou ser HEIC. O aparelho já gera a miniatura; passa a gerar também uma **cópia para análise** (JPEG, lado maior até 2048 px, qualidade 85, sempre orientada), gravada como blob próprio e ligada ao anexo. O **original continua intacto** como evidência. A análise registra o hash da cópia enviada. Resultado: o envio cabe sempre nos limites e o upload é leve em rede de planta (decisão 4).
6. **Limites de uso.** No máximo 3 análises por foto, 5 fotos por item, e um teto diário por unidade (configurável, padrão 500), para custo e abuso. Excedido: mensagem clara e saída "Seguir sem análise".
7. **Privacidade e permissões.** Ver as análises exige a mesma permissão de ver a PT. Pedir análise e conferir exigem poder **editar a etapa** (quem preenche e quem assina a etapa, conforme as regras atuais do formulário). O conteúdo bruto da resposta é gravado, mas só os campos do nosso contrato saem pela API.

### 5.8 Banco

Sem enum novo (o tipo de item é texto no JSON do formulário). Migração com script de publicação normal, uma transação, sem as duas etapas da SPEC 012:

| Objeto | Para quê |
|---|---|
| Funções SQL de `40_formulario.sql` | Reconhecer `verificacao_visual` ao conferir o formulário, gravar a resposta (`{"t","files":[…],"declared"?:{…}}`), `permit_missing` e `permit_blocker` (5.4) |
| `ptw.visual_analysis` | `unit_id`, `id`, `permit_id`, `item_id`, `attachment_id`, `sent_sha256` (cópia enviada), `analysis_key` (`painel_eletrico`), `status`, `provider_analysis_id`, `provider_model`, `provider_version`, `ask_describe`, `result` (jsonb bruto, validado), `error_code`, `requested_by`, `requested_at`, `finished_at`. Só-inclusão exceto a transição `pendente → concluida/falhou` (uma vez) |
| `ptw.visual_review` | `unit_id`, `id`, `analysis_id`, `evaluation_id`, `decision` (`confirmado`/`descartado`), `note`, `reviewed_by`, `reviewed_at`. **Só-inclusão**: a decisão vigente é a mais recente por `(analysis_id, evaluation_id)` |
| `ptw.unit_integration` | `unit_id`, `key` (`visao`, genérico: não leva o nome do fornecedor), `enabled`, `changed_by`, `changed_at`, `last_test_at`, `last_test_ok`. Uma linha por integração |
| Gatilhos | `audit_row` nas três tabelas (eventos da 5.6); `forbid_change` no que é imutável; RLS por unidade e permissões do `ptw_app`, como `version_work_type` |
| Retenção | A análise segue a classe de retenção do modelo da PT (`template.retention_class`), como o resto da trilha |

### 5.9 Contrato da API (OpenAPI)

| Rota | Função |
|---|---|
| `POST /permits/{id}/visual-analyses` | Pede análise de um anexo de um item; `Idempotency-Key`; 202 com `{id, status: pendente}`; 409 se já há uma pendente para o anexo; 422 (`PTW..`) se a integração está desligada, o anexo não é foto desta PT, estourou o limite |
| `GET /visual-analyses/{id}` | Estado e resultado (nossos campos: avaliações com estado, rótulo, classe, conferência vigente) |
| `POST /visual-analyses/{id}/reviews` | Confirma ou descarta uma verificação; motivo obrigatório ao descartar |
| ~~`POST /permits/{id}/visual-analyses/skip`~~ | **Não existe.** "Seguir sem análise" é gravado na própria resposta do item (`skip.reason`, 10+ letras) pela rota de respostas, que já audita (decisão de execução) |
| `GET /visual-analysis/catalog` | O que a unidade oferece: análises disponíveis (chave, nome, verificações com rótulo e política padrão), limites da imagem a enviar e nome do provedor para exibição. **É a única fonte do app** (5.10) |
| `GET/PUT /integrations/{key}` | Situação e habilitar/desabilitar (administrador) |
| `POST /integrations/{key}/test` | Testa a conexão (`readyz`) |

Códigos de erro novos (`PTW..`) entram no `MODELO.md` e na tela com mensagem em português. O `TemplateContent` e o esquema do item ganham `verificacao_visual`.

### 5.10 Plug-and-play: trocar de provedor mexendo só no servidor

Pedido de Hugo (30/11): a integração deve ser plug-and-play, com o front-end isolado do resto, para trocar o provedor de validação das imagens alterando só o back-end. Desenho (portas e adaptadores, mais as práticas que costumam faltar):

**Servidor (`api/src/vision/`)**

| Peça | Papel |
|---|---|
| `port.ts`: `VisionProvider` | **A porta.** `analyze({ imagem, mime, analysisKey, opções }) → ProviderOutcome`, `ready()`, `capabilities` (análises que sabe fazer, formatos, bytes e megapixels máximos, tempo limite). Nada de HTTP, token ou nome de campo do fornecedor aparece fora do adaptador |
| `providers/inteliperm.ts` | **Adaptador** atual: monta o multipart, não segue redirecionamento, valida a resposta contra o contrato do fornecedor, traduz erros HTTP em erros canônicos |
| `providers/fake.ts` | Adaptador de teste e de demonstração (respostas fixas por nome de arquivo), usado nos testes, no e2e e em `PTW_VISION_PROVIDER=fake` |
| `analyses/painel_eletrico.ts` | **Registro de análise** (nosso, estável): as 7 verificações com chave, rótulo, política padrão e dicionário de classes. O adaptador **traduz** a resposta do fornecedor para essa forma |
| `canonical.ts`: `VisualResult` (com `schemaVersion`) | **Contrato canônico**: `requestNewPhoto`, `evaluations[{ key, state, label, classKey, classLabel }]`, `description?`, `provider{ key, label, model, version, analysisId }`. É o que se grava, se manda ao app e se imprime. O bruto do fornecedor fica à parte, em coluna própria, só para auditoria |
| `service.ts` | Orquestra: fila, worker, tempo limite, **uma** nova tentativa para erro de rede, **disjuntor** (abre após 5 falhas seguidas e responde "indisponível" por 60 s sem bater no fornecedor), limites de uso, gravação do resultado e eventos |
| `config` | `PTW_VISION_PROVIDER` (`none` por padrão, `inteliperm`, `fake`), URL e segredo do provedor escolhido. **Trocar de provedor = novo arquivo em `providers/`, uma linha no mapa de adaptadores e a variável**. Nenhuma tela, tabela ou rota muda |
| Teste de conformidade | Uma suíte única que **todo adaptador** precisa passar: devolve só estados e chaves canônicas, respeita os limites declarados, traduz erro/tempo esgotado/foto recusada, nunca devolve segredo. Quem escrever o próximo adaptador roda a mesma suíte |
| `README` em `api/src/vision/` | "Como trocar o provedor" em 6 passos, com o gabarito do adaptador |

**App (`ptw-mockup-v2/src/features/visual-analysis/`)**

- **Um módulo só**, com uma porta de entrada (`index.ts`): o cartão do item no preenchimento, a vista somente leitura, o editor do item, a tabela da folha impressa, a página de integração, os ganchos e o cliente HTTP próprio. O resto do app **só importa de `index.ts`**; uma regra do ESLint (`no-restricted-imports`) barra importar os arquivos internos e barra o módulo de importar de áreas de negócio (permissões, PT, modelos), exceto pelos tipos públicos.
- **O app só conhece o contrato canônico**, nunca o fornecedor: não há URL, token, nome de fornecedor nem campo do fornecedor no app. O nome do provedor que aparece na tela ("Análise automática: <nome> · <versão>") é um texto que o servidor manda.
- **O app não tem dicionário próprio** de verificações ou classes: tudo (rótulos, política padrão, limites da imagem) vem de `GET /visual-analysis/catalog` e de cada resultado. Nova análise (ex.: EPI) aparece no editor sem mudar o app.
- **Pontos de contato com o resto do app** (os únicos): o registro de tipos de item (`verificacao_visual`), o editor de itens, o Formulário (cartão e leitura), a folha impressa, a rota Configuração › Integrações e os rótulos de auditoria. Cada um é uma linha que chama o módulo.
- Sem o servidor oferecer análise (`provider: none`, integração desligada), o módulo se recolhe: o item mostra só "Seguir sem análise" e o editor desabilita o tipo de item, sem erro.

**Contrato e evolução**
- O contrato canônico tem `schemaVersion`; acrescentar campo é compatível, trocar o significado de um sobe a versão e o servidor continua entendendo a anterior (resultados gravados nunca são reescritos).
- Cada resultado guarda `provider.key`, modelo e versão: dá para saber, anos depois, qual provedor viu cada foto, e comparar provedores no mesmo modelo.
- Mudar de provedor **não** reanalisa PTs antigas; elas guardam o resultado e o texto do momento.
- Falhas do provedor nunca vazam para o app com detalhe técnico: o app recebe um código canônico (`indisponivel`, `foto_recusada`, `tempo_esgotado`, `limite_de_uso`, `desligada`) e o servidor registra o detalhe no log, sem token.

## 6. Pontos a decidir (todos decididos pelo recomendado; ver o registro no fim)

1. **Onde a verificação mora.** (A) Novo tipo de item `verificacao_visual` (recomendado: reaproveita seção, etapa, completude e impressão); (B) um campo ligado ao item `anexo` ("analisar esta foto"); (C) configuração do modelo inteiro, como a política elétrica (`form.electrical`). **Recomendado: A.** B mistura duas coisas; C não deixa escolher a etapa nem repetir antes/depois.
2. **Como o Docker local alcança o serviço externo.** (A) Repassador de destino fixo `visao-gateway`, como o do LDAP (recomendado); (B) liberar saída para a API (quebra "API sem saída para a internet"); (C) não oferecer a análise no Docker local, só na homologação. **Recomendado: A.**
3. **Quem confirma e o que impede.** (A) Pessoa sempre confirma; impede só se confirmada e configurada como impeditiva (recomendado); (B) a análise impede sozinha qualquer `conferir`; (C) só informa, sem impedir nunca. **Recomendado: A.** B transfere a decisão para uma máquina que o próprio fornecedor chama de "apoio"; C perde o ganho de segurança.
4. **Imagem enviada.** (A) Cópia reduzida gerada no aparelho (recomendado); (B) o original quando couber nos limites, senão reduz no servidor; (C) sempre o original e recusar o que passar do limite. **Recomendado: A.**
5. **`pedir_nova_foto`.** (A) Item incompleto até haver foto sem essa sugestão, com a saída "Manter assim" justificada (recomendado); (B) só aviso; (C) obrigatório sem saída. **Recomendado: A.**
6. **Serviço fora do ar.** (A) Seguir sem análise com justificativa, por padrão, e o autor pode desligar essa saída por item (recomendado); (B) sempre permitir; (C) nunca permitir. **Recomendado: A.**
7. **Quando começa a análise.** (A) Automática ao gravar a foto, com "Analisando…" não bloqueante (recomendado); (B) por botão "Analisar". **Recomendado: A.** B soma um toque na obra; o custo de uma análise a mais é baixo perto do risco de esquecer.
8. **Descrição visual (texto livre).** (A) Não oferecer agora (recomendado); (B) opção por item, desligada. **Recomendado: A.** É mais lenta (até 240 s), texto gerado que ninguém conferiu, e entra na evidência da PT. Pode entrar depois sem refazer nada.
9. **Limites de uso.** (A) 3 análises por foto, 5 fotos por item, 500 por dia e unidade (recomendado, ajustável); (B) sem limite. **Recomendado: A.**
10. **Quem liga a integração.** (A) Quem já administra Configuração (recomendado); (B) permissão nova "Gerenciar integrações". **Recomendado: A**, e criar a permissão própria quando houver a segunda integração.
11. **Sugestão no editor para modelos elétricos.** (A) Mostrar a sugestão quando o escopo tem o tipo "Elétrico" (recomendado); (B) não sugerir. **Recomendado: A.**
12. **Etiqueta na lista de PTs ("ponto confirmado").** (A) Fora desta spec (recomendado); (B) incluir. **Recomendado: A.**
13. **Fotos reais antes do piloto.** O guia pede combinar com o responsável do piloto **quais fotos reais podem ser enviadas**. (A) Começar só com fotos de painéis, orientando para não fotografar pessoas, e **não habilitar a integração em produção** até a segurança da informação aprovar; (B) liberar já. **Recomendado: A**: o código fica pronto e desligado.

## 7. Fora do escopo

- Outros tipos de análise (EPI, andaime, área isolada com pessoas). O registro de análises já os prevê, sem tela nem rota próprias.
- Desenhar caixas sobre a foto (o fornecedor não entrega coordenadas).
- Decidir pela pontuação (`pontuacao`): só o estado manda.
- Análise de vídeo, de foto HEIC no servidor, ou foto enviada por outra via que não a câmera/seletor do item.
- Reanálise em lote de PTs antigas.
- Aviso por notificação ("há ponto para conferir") a quem assina.

## 8. Plano (fases)

1. **Servidor e banco (sem tela):** tipo de item nas funções SQL, tabelas, adaptador + fake, worker, rotas, trilha, `unit_integration`, testes de contrato e de banco real (resposta do fornecedor simulada com as três fotos de exemplo do kit e as respostas do guia). Gateway de saída e segredo no Compose. Script de publicação.
2. **Modelo:** item no editor, resumo, ativação, pacote do modelo, Configuração › Integrações.
3. **Preenchimento:** cartão do item (foto, análise, conferência), cópia reduzida no aparelho, polling, falhas e "Seguir sem análise".
4. **Leitura:** Formulário somente leitura, folha impressa, Auditoria.
5. **Prova:** e2e com câmera simulada e fornecedor falso (resultado `conferir`, `sem_alerta`, `pedir_nova_foto`, erro, tempo esgotado); depois, com o token real, uma chamada de **teste de conexão** e uma foto sintética, sem fotos da planta.

Testes que ficam: unidade (regras de completude e impedimento, dicionário de rótulos, mapa de tons), contrato (esquema, validação da resposta do fornecedor, erros), banco real (só-inclusão, completude, bloqueio), e2e (fluxo do celular em 360 px, teclado e leitor de tela no cartão).

## 9. Riscos e perguntas ao fornecedor

1. **Retenção e uso das fotos pelo fornecedor** (quanto tempo guarda, se treina modelo com elas, onde fica). Sem resposta, a integração fica desligada em produção (decisão 13).
2. **Lista completa de `classe_visual`** por verificação e o **significado de `pontuacao`**. Até lá, rótulo genérico para classe desconhecida e a pontuação não aparece na tela.
3. **SLA e limites de taxa.** O guia pede 120–150 s de espera; o que o cliente deve fazer em 429/503?
4. **Tempo máximo de requisição e de processo na Vercel** (conta e plano) e se o container mantém o worker vivo; do contrário, a execução assíncrona vira uma fila no banco com varredura.
5. **Custo por análise** e quem paga por unidade; o teto diário (decisão 9) protege, mas o orçamento é do negócio.
6. **O token do kit** apareceu em texto puro num `.zip`. Tratar como segredo, guardar só no servidor e pedir ao fornecedor outro token para produção, separado do usado em testes.
7. **Falso negativo.** "Sem alerta visual" não é garantia. A nota fixa e a conferência humana existem por isso; o treinamento de quem preenche deve dizer o mesmo.

## 10. Resultado da execução

**Decisões:** as 13 do §6 foram aplicadas pelo recomendado (1A, 2A, 3A, 4A, 5A, 6A, 7A, 8A, 9A, 10A, 11A, 12A, 13A), mais a arquitetura plug-and-play do §5.10.

**Banco** (`db/schema/47_visao.sql`, mudanças em `40`, `50`, `60`): tabelas `unit_integration`, `visual_analysis`, `visual_review` (só-inclusão, com RLS e auditoria); funções `visual_missing`/`visual_blocker` chamadas por `permit_missing`/`permit_blocker`; erros PTW35 (integração desligada/anexo inválido), PTW36 (limites: uma pendente, 3 por foto, 500 por dia), PTW37 (conferência inválida); ativar versão com o item exige a integração ligada (PTW35). `invariants.sql`: 699 verificações.

**API** (`api/src/vision/`): porta `VisionProvider`, contrato canônico `VisualResult` (`schemaVersion: 1`), registro de provedores (`inteliperm`, `fake`), disjuntor, serviço assíncrono com varredura de pendências, suíte de conformidade reutilizável (`describeProviderConformance`). Rotas de catálogo, análises, conferência e integração (grant `cadastro`). Provedor padrão `none`; token só como segredo do servidor (`/run/secrets/visao_token` ou `PTW_VISAO_TOKEN`). `compose.visao.yaml` traz o `visao-gateway` (repassador TCP, TLS ponta a ponta).

**App** (`src/features/visual-analysis/`): módulo isolado, uma entrada (`index.ts`), único arquivo que toca o app é `host.tsx`; regra de ESLint garante a fronteira. Item no editor (política por verificação, mín./máx. de fotos, seguir sem análise), cartão de preenchimento em três momentos, cópia reduzida no aparelho (JPEG ≤ 2048 px + SHA-256), conferência e "Manter assim" justificada, Formulário só leitura, folha impressa, pacote de modelo (`verificacao_visual`), Configuração › Integrações, rótulos de Auditoria.

**Testes:** API 28 de visão passam (banco real + provedor falso); app 499 passam (inclui `rules.test.ts`); tsc e eslint limpos nos dois.

**Ajustes em relação ao texto acima:** não há rota própria de "seguir sem análise" (fica na resposta do item); a descrição em texto livre não existe (decisão 8A).

**Limites conhecidos:** a semântica de `pontuacao` e a lista completa de `classe_visual` do fornecedor são desconhecidas (a tela decide só pelo estado; classe desconhecida aparece como "Classe: x"); o espelho de completude no app cobre contagem de fotos e justificativa, o servidor aplica o restante; a retenção segue a do modelo do formulário. Integração **desligada por padrão**; produção só depois da aprovação da segurança da informação (decisão 13) e com token separado do usado nos testes.

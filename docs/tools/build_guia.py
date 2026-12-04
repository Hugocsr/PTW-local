"""Gera docs/guia-do-projeto.html: guia, arquitetura e requisitos do PTW, num arquivo só (sem rede)."""
import base64, datetime, glob, html, json, os, re
import markdown, yaml

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
G = HERE
OUT = f"{ROOT}/docs/guia-do-projeto.html"
esc = html.escape

def md(text):
    text = re.sub(r"Teste-local-2026!", "(senha de teste: ver OPERACAO.md)", text)
    return markdown.markdown(text, extensions=["tables", "fenced_code", "sane_lists"])

def svg(name, alt):
    data = base64.b64encode(open(f"{G}/svg/{name}.svg", "rb").read()).decode()
    return (f'<figure class="diagram"><img loading="lazy" alt="{esc(alt)}" src="data:image/svg+xml;base64,{data}">'
            f'<figcaption>{esc(alt)} · <button type="button" class="link zoom">ampliar</button></figcaption></figure>')

def read(p):
    return open(f"{ROOT}/{p}", encoding="utf-8").read()

# ---------------------------------------------------------------- dados extraídos
db = json.load(open(f"{G}/db.json"))
api = yaml.safe_load(open(f"{ROOT}/ptw-server/api/openapi.yaml"))
TAG_LABEL = {"cadastro": "Cadastro", "pt": "Permissões de trabalho", "modelos": "Modelos", "auditoria": "Auditoria", "sessao": "Sessão",
             "governanca": "Governança", "anexos": "Anexos", "sistema": "Sistema", "analise_visual": "Análise visual",
             "identidade": "Identidade visual", "integracoes": "Integrações"}
ops = []
for path, item in api["paths"].items():
    for method, o in item.items():
        if method not in ("get", "post", "put", "patch", "delete", "head"): continue
        tag = (o.get("tags") or ["-"])[0]
        desc = o.get("summary") or (o.get("description") or "").split("\n")[0] or o.get("operationId", "")
        ops.append((tag, method.upper(), path, o.get("operationId", ""), desc))
ops.sort(key=lambda x: (list(TAG_LABEL).index(x[0]) if x[0] in TAG_LABEL else 99, x[2], x[1]))

def spec_meta(path):
    t = open(path, encoding="utf-8").read()
    title = (re.search(r"^#\s+(.+)$", t, re.M) or [None, os.path.basename(path)])[1]
    st = re.search(r"Status\W*\|?\s*(.+)", t)
    status = re.sub(r"[*|]", "", st.group(1)).strip() if st else ""
    dt = re.search(r"\|\s*Data\s*\|\s*([0-9/]+)", t)
    date = dt.group(1) if dt else (re.search(r"\((\d\d/\d\d/\d{4})\)", status) or [None, ""])[1]
    low = status.lower()
    kind = "ok" if ("execut" in low and "em execu" not in low) or "implementada" in low else ("wip" if "em execu" in low else "pending")
    return title, status, date, kind, t

specs = [(os.path.basename(p), *spec_meta(p)) for p in sorted(glob.glob(f"{ROOT}/specs/*.md"))]
fab = [(os.path.relpath(p, f"{ROOT}/fabrica/specs"), *spec_meta(p)) for p in sorted(glob.glob(f"{ROOT}/fabrica/specs/**/*.md", recursive=True))]
rels = []
for p in sorted(glob.glob(f"{ROOT}/deploy/releases/*.md")):
    t = open(p, encoding="utf-8").read()
    title = (re.search(r"^#\s+(.+)$", t, re.M) or [None, os.path.basename(p)])[1]
    has_sql = os.path.exists(p[:-3] + ".sql")
    rels.append((os.path.basename(p), title, has_sql, t))
extra_sql = [os.path.basename(p) for p in sorted(glob.glob(f"{ROOT}/deploy/releases/*.sql")) if not os.path.exists(p[:-4] + ".md")]

modelo_md = read("ptw-server/db/MODELO.md")
tips = dict(re.findall(r'^\s+(\w+): "([^"]+)",', read("ptw-mockup-v2/src/core/permitTags.ts").split("STATE_TIP")[1].split("}")[0], re.M))
STATE_NAMES = {"rascunho": "Rascunho", "em_analise": "Em análise", "devolvida": "Devolvida", "emitida": "Emitida", "ativa": "Ativa",
               "suspensa": "Suspensa", "entregue": "Entregue", "encerrada": "Encerrada", "cancelada": "Cancelada", "expirada": "Expirada"}
state_tbl = "<table><thead><tr><th>Estado</th><th>Significado (o mesmo texto do app)</th></tr></thead><tbody>" + "".join(
    f"<tr><td><b>{STATE_NAMES[k]}</b></td><td>{esc(v)}</td></tr>" for k, v in tips.items() if k in STATE_NAMES) + "</tbody></table>"
err_tbl = re.search(r"## Códigos de erro\n(.+?)(\n## |\Z)", modelo_md, re.S).group(1)

# ---------------------------------------------------------------- seções
TODAY = datetime.date.today().strftime("%d/%m/%Y")

home = f"""
<section class="hero">
  <p class="eyebrow">PTW · Permissão de Trabalho com interface SGI</p>
  <h1>Guia do projeto</h1>
  <p class="lead">Um só documento para operar, entender e evoluir o sistema: acessos, arquitetura, banco de dados, fluxos, guia de uso, requisitos e o histórico de especificações.</p>
  <p class="meta">Gerado em {TODAY} a partir do repositório (<code>specs/</code>, <code>deploy/releases/</code>, <code>ptw-server/db/schema</code>, <code>openapi.yaml</code>, README, OPERACAO, PRODUCT, DESIGN e AGENTS). Para atualizar, rode <code>python3 docs/tools/build_guia.py</code> conforme o README da pasta <code>docs/</code>.</p>
</section>
<div class="cards">
  <a class="card" href="#acessos"><b>Acessos</b><span>Ambientes, endereços, logins, permissões e variáveis.</span></a>
  <a class="card" href="#arquitetura"><b>Arquitetura</b><span>Módulos do app e da API, {len(ops)} operações da API, integrações.</span></a>
  <a class="card" href="#banco"><b>Banco de dados</b><span>{len(db['tables'])} tabelas em 5 domínios, {len(db['fks'])} chaves estrangeiras, diagramas.</span></a>
  <a class="card" href="#workflows"><b>Workflows</b><span>Ciclo da PT, etapas, assinatura, login, modelos, delegação.</span></a>
  <a class="card" href="#guia"><b>Guia do usuário</b><span>Passo a passo: cadastros, modelo de PT, criar e conduzir uma PT.</span></a>
  <a class="card" href="#requisitos"><b>Requisitos</b><span>Propósito, princípios, requisitos funcionais e não funcionais, regras.</span></a>
  <a class="card" href="#specs"><b>Specs e mudanças</b><span>{len(specs)} specs do produto, {len(fab)} da fábrica e {len(rels)} publicações.</span></a>
</div>
<h2>O sistema em uma página</h2>
<div class="grid2">
<div>
<p><b>O que é.</b> Um sistema de Permissão de Trabalho (PT) que a planta roda no próprio servidor, na rede interna, sem depender de internet. Também roda hospedado (Vercel + Supabase) para homologação.</p>
<p><b>Quem usa.</b> Quem solicita, analisa, emite, executa, entrega e encerra trabalhos; e a administração, que mantém cadastros, modelos, acessos e auditoria.</p>
<p><b>O que garante.</b> Autorização inequívoca para trabalhar, separação de funções, um equipamento com no máximo uma PT aberta, e trilha de auditoria encadeada por SHA-256 com retenção mínima de 5 anos.</p>
</div>
<div>
<table class="kv">
<tr><th>App</th><td>React + TypeScript + Vite + Tailwind + shadcn/ui (<code>ptw-mockup-v2</code>)</td></tr>
<tr><th>API</th><td>Fastify + contrato OpenAPI (<code>ptw-server/api</code>)</td></tr>
<tr><th>Banco</th><td>PostgreSQL 18, schema <code>ptw</code>, RLS por unidade, regras em gatilhos e funções</td></tr>
<tr><th>Arquivos</th><td>S3 compatível (SeaweedFS local; bucket <code>ptw-arquivos</code>)</td></tr>
<tr><th>Login</th><td>LDAP/AD com TLS; OpenLDAP de teste no Preview</td></tr>
<tr><th>Hospedagem</th><td>Docker Compose na planta; contêiner único na Vercel + Supabase na homologação</td></tr>
</table>
</div>
</div>
"""

acessos = f"""
<h1>Acessos</h1>
<p class="note">Este documento não contém senhas. Senhas de teste ficam nos segredos do ambiente (Vercel) ou no guia de operação local; na planta, a senha é a do AD e nunca é guardada pelo PTW.</p>
<h2>Ambientes</h2>
<table>
<thead><tr><th>Ambiente</th><th>Endereço</th><th>Dados</th><th>Login</th></tr></thead>
<tbody>
<tr><td><b>Homologação (Vercel Preview)</b><br><small>projeto <code>ptw</code> · time <code>hc-4634</code> · branch <code>ptw-sgi</code></small></td>
<td><a href="https://ptw-git-ptw-sgi-hc-4634.vercel.app" target="_blank" rel="noopener">ptw-git-ptw-sgi-hc-4634.vercel.app</a></td>
<td>Supabase, projeto <code>efhgntihkukbcxigmixe</code> (PostgreSQL) + S3</td>
<td>OpenLDAP de teste embutido (<code>PTW_LDAP_MODE=preview</code>)</td></tr>
<tr><td><b>Demonstração local</b><br><small>em memória, volta ao cenário inicial ao recarregar</small></td>
<td><code>http://127.0.0.1:5176</code></td><td>Cenário fictício de celulose</td><td>Troca de pessoa sem senha</td></tr>
<tr><td><b>Laboratório local (Docker)</b></td><td><code>https://localhost</code> (ou a porta escolhida)</td><td>PostgreSQL + SeaweedFS locais, carga fictícia</td><td>OpenLDAP local com contas de teste</td></tr>
<tr><td><b>Planta (produção)</b></td><td>Nome DNS definido em <code>PTW_HOSTS</code></td><td>Servidor da planta</td><td>AD/LDAP da empresa, com TLS</td></tr>
</tbody></table>

<h2>Logins de homologação (Preview)</h2>
<table>
<thead><tr><th>Login</th><th>Nome</th><th>Acesso administrativo</th><th>Onde fica a senha</th></tr></thead>
<tbody>
<tr><td><code>marina.costa</code></td><td>Marina Costa</td><td>Sim: grupo <code>ptw-admins</code> (Cadastro, Modelos, Auditoria, Exportação)</td><td><code>PTW_PREVIEW_LOGIN_PASSWORD</code></td></tr>
<tr><td><code>rafael.nunes</code></td><td>Rafael Nunes</td><td>Não (por cargos)</td><td rowspan="3"><code>PTW_PREVIEW_USERS_JSON</code><br><small>JSON <code>{{"login": "senha"}}</code>; cada senha ≥ 20 caracteres e distinta</small></td></tr>
<tr><td><code>paulo.lima</code></td><td>Paulo Lima</td><td>Não (por cargos)</td></tr>
<tr><td><code>ramon.matos</code></td><td>Ramon Matos</td><td>Não pelo diretório; pode receber pelo Grupo SGI</td></tr>
</tbody></table>
<p>Para entrar, a pessoa também precisa existir em <b>Acesso › Usuários</b> com o <b>mesmo login</b>, ativa, habilitada e com a conta no prazo. Os logins do Preview são fixos em <code>deploy/preview-users.mjs</code>; incluir outro exige mudar esse arquivo.</p>

<h2>Como dar acesso a uma pessoa</h2>
<ol>
<li><b>Login:</b> cadastre a pessoa em Acesso › Usuários com o login do diretório (na planta, o usuário do AD).</li>
<li><b>Cargos (o que assina):</b> no mesmo cadastro, cargos com escopo no local (o local e abaixo; sem escopo = unidade inteira) e validade.</li>
<li><b>Permissões administrativas (o que administra):</b> crie um <b>Perfil de acesso</b> com as permissões, ligue-o a um <b>Grupo SGI</b> e inclua a pessoa como membro. A permissão vale na próxima requisição. Só se concede o que se tem.</li>
</ol>
<table>
<thead><tr><th>Permissão</th><th>Libera</th></tr></thead>
<tbody>
<tr><td><code>cadastro</code> · Gestão de cadastros</td><td>Ativos, Usuários, Catálogos (tipos e listas), Grupos, Perfis, Delegações, Integrações</td></tr>
<tr><td><code>modelos</code> · Gestão de modelos</td><td>Modelos de PT (criar, importar, ativar) e Identidade visual</td></tr>
<tr><td><code>auditoria</code> · Auditoria</td><td>Tela de Auditoria e verificação da trilha</td></tr>
<tr><td><code>exportacao</code> · Exportação</td><td>Gerar e baixar exportações da trilha e de modelos</td></tr>
</tbody></table>
<p class="note">Assinar, emitir e os demais atos de PT não vêm dessas permissões: o banco decide por cargo, validade, local e separação de funções.</p>

<h2>Rodar localmente</h2>
<h3>Demonstração (só o app)</h3>
<pre><code>cd ptw-mockup-v2
npm.cmd ci
npm.cmd run dev:demo        # http://127.0.0.1:5176</code></pre>
<h3>Laboratório completo (Docker)</h3>
<pre><code>cd ptw-server
python tools/ptw_instalar.py --local                                    # sobe tudo com LDAP de teste
docker compose -f compose.yaml -f compose.ldap-test.yaml up -d          # subir de novo
docker compose -f compose.yaml -f compose.ldap-test.yaml stop           # parar</code></pre>
<h3>Conferências</h3>
<pre><code>cd ptw-mockup-v2 &amp;&amp; npm.cmd run check &amp;&amp; npm.cmd run build     # app: tipos, lint, testes, build
cd ptw-server/api &amp;&amp; node scripts/sync-shared.mjs --check           # núcleo compartilhado igual ao do app
npm run gen:api                                                    # regenera o contrato OpenAPI (api e app)</code></pre>

<h2>Publicar na homologação</h2>
<ol>
<li>Se a publicação tem <code>.sql</code> em <code>deploy/releases/</code>, rode-o no SQL Editor do Supabase <b>antes</b> do push (como dono, seguindo as etapas do arquivo).</li>
<li><code>git add -A</code> · <code>git commit</code> · <code>git push origin ptw-sgi</code>. A Vercel gera o deploy do Preview.</li>
<li>Se trocar variáveis de ambiente, faça <b>Redeploy</b> do deploy mais recente da branch (não de um deploy antigo).</li>
<li>Em caso de erro, veja <b>Vercel › ptw › Logs</b>: o contêiner registra o motivo ao não subir.</li>
</ol>

<h2>Variáveis de ambiente</h2>
<table>
<thead><tr><th>Variável</th><th>Para quê</th></tr></thead>
<tbody>
<tr><td><code>PTW_UNIT</code></td><td>Código da unidade cadastrada (ex.: <code>UN-01</code>)</td></tr>
<tr><td><code>PTW_DB_HOST</code>, <code>PTW_DB_PASSWORD</code>, <code>PTW_DB_PORT</code>, <code>PTW_DB_NAME</code>, <code>PTW_DB_USER</code>, <code>PTW_DB_POOL</code></td><td>Conexão PostgreSQL (papel de aplicação <code>ptw_api</code>)</td></tr>
<tr><td><code>PTW_DB_LISTEN_PORT</code>, <code>PTW_DB_PREPARE</code>, <code>PTW_DB_IDLE_SECONDS</code>, <code>PTW_DB_CA_PEM</code></td><td>Supabase: pooler transacional (6543), sessão separada para LISTEN (5432), CA</td></tr>
<tr><td><code>PTW_S3_URL</code>, <code>PTW_S3_KEY</code>, <code>PTW_S3_SECRET</code>, <code>PTW_S3_REGION</code></td><td>Armazenamento de anexos</td></tr>
<tr><td><code>PTW_LDAP_CONFIG_JSON</code>, <code>PTW_LDAP_BIND_PASSWORD</code>, <code>PTW_LDAP_CA_PEM</code></td><td>Login no AD/LDAP da planta</td></tr>
<tr><td><code>PTW_LDAP_MODE=preview</code>, <code>PTW_PREVIEW_LOGIN_PASSWORD</code>, <code>PTW_PREVIEW_USERS_JSON</code></td><td>Diretório de teste do Preview (só com <code>VERCEL_ENV=preview</code>)</td></tr>
<tr><td><code>PTW_LOGIN_LIMIT</code></td><td><code>1</code> liga o limite de tentativas (desligado por padrão)</td></tr>
<tr><td><code>PTW_SESSION_HOURS</code>, <code>PTW_SESSION_IDLE_MINUTES</code>, <code>PTW_DRAFT_AUTOSAVE_SECONDS</code></td><td>Sessão (12 h / 30 min) e salvamento automático do rascunho (5 s)</td></tr>
<tr><td><code>PTW_VISION_PROVIDER</code>, <code>PTW_VISAO_URL</code>, <code>PTW_VISAO_TOKEN</code></td><td>Verificação visual (opcional; token só como segredo do servidor)</td></tr>
</tbody></table>
"""

def folder_table(rows):
    return "<table><thead><tr><th>Pasta</th><th>Responsabilidade</th></tr></thead><tbody>" + "".join(
        f"<tr><td><code>{esc(a)}</code></td><td>{b}</td></tr>" for a, b in rows) + "</tbody></table>"

app_rows = [
    ("src/core", "Núcleo de regras puro e testado (estados, assinatura, elegibilidade, formulário, modelos, pacotes, QR, Status da PT, regras do Fluxo). Espelhado na API por <code>sync-shared</code>."),
    ("src/components/work", "Operação: Dashboard, Solicitações (Quadro), Nova PT, página da PT, assinaturas, parar/retomar, prorrogar, QR."),
    ("src/components/registry", "Configuração: Ativos, Usuários, Catálogos, Modelos (Etapas com o Escopo como etapa 1, Importar/exportar, Pré-visualização), importação, Grupos, Perfis, Delegações."),
    ("src/components/audit", "Auditoria: trilha, leitura humana dos eventos, verificação, exportação."),
    ("src/components/shell · ui", "Menu lateral, cabeçalhos, Status, InfoTip; componentes shadcn/ui no padrão SGI Forces."),
    ("src/data", "Portas de dados: <code>api</code> (servidor) e <code>memory</code> (demonstração); cache e sincronização por eventos."),
    ("src/registry · permit · audit", "Tipos e lojas de estado (cadastro, PT, auditoria)."),
    ("src/demo", "Cenários fictícios (celulose, SGI) para demonstração."),
    ("src/features/visual-analysis", "Verificação visual de painéis (SPEC 020)."),
]
api_rows = [
    ("src/routes", "Rotas por domínio: sessão, cadastro, modelos, PTs, anexos, auditoria, governança, identidade, análise visual, sistema."),
    ("src/repo", "Acesso ao banco por domínio (SQL parametrizado, contexto da sessão, If-Match)."),
    ("src/contract", "OpenAPI carregado e validado: entrada e (em teste) resposta conferidas contra o contrato."),
    ("src/session", "Login LDAP, cookie e CSRF, grants (diretório + Grupos SGI), pessoa da sessão."),
    ("src/http", "Idempotência, If-Match, request id, eventos (SSE a partir do LISTEN/NOTIFY)."),
    ("src/storage", "Cliente S3 (anexos por SHA-256)."),
    ("src/vision", "Provedores de verificação visual trocáveis, disjuntor e serviço."),
    ("src/shared", "Cópia do núcleo do app (<code>node scripts/sync-shared.mjs</code>; <code>--check</code> confere)."),
]
db_rows = [
    ("00_base.sql", "Tipos, contexto da sessão, registros só de inclusão."),
    ("10_cadastro.sql", "Unidade, tipos, locais, ativos e relações, pessoas e cargos, listas."),
    ("20_modelos.sql", "Modelos, versões, etapas, assinaturas, separações, Status da PT, formulário congelado."),
    ("25_appearance.sql · 26_governance.sql", "Identidade visual; grupos, perfis, delegações."),
    ("30_pt.sql · 40_formulario.sql · 45_eletrica.sql", "PT e seus atos; respostas e validação do formulário; módulo elétrico (isolamento, revalidação)."),
    ("47_visao.sql", "Integrações e análises visuais."),
    ("50_auditoria.sql", "Trilha encadeada (SHA-256), partições, âncoras, exportações, proteção contra DDL."),
    ("60_acesso.sql", "Sessões, tentativas de login, idempotência, papéis e RLS da API."),
]

api_tbl = []
cur = None
for tag, m, p, opid, desc in ops:
    if tag != cur:
        api_tbl.append(f'<tr class="group"><td colspan="3">{esc(TAG_LABEL.get(tag, tag))}</td></tr>'); cur = tag
    api_tbl.append(f'<tr><td><span class="m m-{m.lower()}">{m}</span></td><td><code>{esc(p)}</code></td><td>{esc(desc)}</td></tr>')

arquitetura = f"""
<h1>Arquitetura</h1>
{svg("wf-arquitetura", "Visão geral: clientes, contêiner, dados e integrações")}
<h2>Camadas</h2>
<div class="grid3">
<div class="box"><h3>App</h3><p>SPA React. Mostra o que a pessoa pode fazer e pré-confere regras no núcleo (<code>core</code>) para dar a mensagem antes do servidor, mas quem decide é o banco. Rotas por hash (<code>#solicitacoes</code>, <code>#pt/&lt;id&gt;</code>, <code>#modelos</code>…). Responsivo: 390, 768, 1024 e 1440 px.</p></div>
<div class="box"><h3>API</h3><p>Fastify, sem regra de negócio própria além de sessão e contrato: abre a transação com <code>set_context</code> (unidade, pessoa, grants) e chama as funções do banco. Conferência da sessão e trabalho da tela na <b>mesma transação</b> (SPEC 034: 4 idas e voltas ao banco por chamada, antes 11). Idempotency-Key em escritas, If-Match em edições, SSE para atualizar abas e aparelhos.</p></div>
<div class="box"><h3>Banco</h3><p>Fonte da verdade: estados, assinaturas, elegibilidade, separação de funções, trava de equipamento, completude do formulário e auditoria ficam em funções e gatilhos. RLS isola a unidade. Erros de regra têm códigos <code>PTWnn</code>.</p></div>
</div>
<h2>Módulos do app (<code>ptw-mockup-v2</code>)</h2>
{folder_table(app_rows)}
<h2>Módulos da API (<code>ptw-server/api</code>)</h2>
{folder_table(api_rows)}
<h2>Esquema do banco (<code>ptw-server/db/schema</code>)</h2>
{folder_table(db_rows)}
<h2>Interface e Design System</h2>
<p>Padrão visual SGI Forces (DESIGN.md é a fonte). Componentes shadcn/ui em <code>components/ui</code>; moldura de página, cabeçalho, painel lateral e listas em <code>components/shell/Page.tsx</code>.</p>
<table><thead><tr><th>Tema</th><th>Regra</th></tr></thead><tbody>
<tr><td>Cores de estado</td><td><code>ok</code> verde (concluído, ativo) · <code>pending</code> azul (sua vez, em andamento, rascunho de versão a ativar) · <code>attention</code> âmbar (revisar, vence em breve, modelo sem versão ativa) · <code>stop</code> vermelho (parado, bloqueado, erro) · <code>neutral</code> cinza. Sempre com ícone ou palavra, nunca só cor. Não mudam com o tema da planta.</td></tr>
<tr><td>Tipografia</td><td>Corpo 14px; rótulo de propriedade (<code>type-label</code>) 12/600 em tinta, caixa normal; cabeçalho de tabela (<code>type-th</code>) 12/600 caixa alta.</td></tr>
<tr><td>Cabeçalho de página</td><td>Título, badge de situação ao lado (<code>titleBadge</code>) ou linha de meta, e as ações: uma primária, até duas secundárias, o resto no ⋯. Ação com consequência pede confirmação num balão.</td></tr>
<tr><td>Painel lateral</td><td><code>SidePanel</code>: ações e propriedades à direita a partir de xl; abaixo de xl, em cima do conteúdo, sem duplicar.</td></tr>
<tr><td>Ações</td><td>Ação não permitida é omitida (não aparece desativada sem motivo). Destrutiva discreta: contorno vermelho; Parar: vermelho preenchido.</td></tr>
<tr><td>Responsivo</td><td>Conferido em 390, 768, 1024 e 1440 px; alvos de toque de 44px no celular.</td></tr>
</tbody></table>
<h2>Integrações</h2>
<table><thead><tr><th>Integração</th><th>Como</th><th>Observações</th></tr></thead><tbody>
<tr><td>LDAP / AD</td><td>Busca + bind com TLS verificado; grupos de acesso e administrativos</td><td>Associação direta a grupos; identidade fixada por <code>objectGUID</code>/<code>entryUUID</code> no 1º login</td></tr>
<tr><td>Armazenamento S3</td><td>Anexos endereçados por SHA-256 (<code>&lt;unidade&gt;/&lt;aa&gt;/&lt;sha256&gt;</code>)</td><td>SeaweedFS local; bucket privado na hospedagem</td></tr>
<tr><td>Verificação visual</td><td>Provedor trocável (hoje InteliPerm Visão), só pelo servidor</td><td>Desligada por padrão; provedor falso para testes</td></tr>
<tr><td>Supabase</td><td>PostgreSQL da homologação, via pooler + sessão de LISTEN</td><td>Scripts de publicação rodam no SQL Editor como dono</td></tr>
<tr><td>Vercel</td><td>Runtime Container com <code>Dockerfile.vercel</code> (Caddy + app + API)</td><td>Várias instâncias coordenadas pelo banco (SPEC 021)</td></tr>
<tr><td>Skill <code>ptw-modelo-de-formulario</code></td><td>Gera o pacote <code>ptw.modelo/1</code> a partir do formulário da planta</td><td>Fora do app; o app só importa e uma pessoa revisa</td></tr>
</tbody></table>
<h2>Segurança e integridade</h2>
<ul>
<li><b>Trilha de auditoria:</b> toda escrita, recusa, acesso e evento do sistema entra numa cadeia SHA-256 por unidade; tabelas da trilha não aceitam alteração nem exclusão; âncora diária assinada e verificador independente.</li>
<li><b>Registros só de inclusão:</b> assinaturas (só podem ser anuladas), anexos, revisões, prorrogações, formulário congelado.</li>
<li><b>Sessão:</b> cookie com hash no banco, CSRF, expiração absoluta e por inatividade, grants congelados na sessão. Conferida a cada requisição, na mesma transação do trabalho (sessão, conta e grupos numa consulta): conta desativada derruba na hora.</li>
<li><b>Segredos:</b> só em variáveis/segredos do servidor; nunca no Git, no banco ou no navegador.</li>
</ul>
<h2>Desempenho (SPEC 034)</h2>
<table><thead><tr><th>Ponto</th><th>Como funciona</th><th>Ganho medido</th></tr></thead><tbody>
<tr><td>Transação por requisição</td><td>A autenticação deixa a transação aberta para a rota (<code>requestScope</code> em <code>db.ts</code>); contexto e primeira consulta vão juntos. Fluxo de eventos e envio de arquivo autenticam à parte.</td><td>11 → 4 idas e voltas (~0,45 s a menos por chamada entre regiões, estimado)</td></tr>
<tr><td>Busca do Quadro</td><td>Ramos com índice juntados por UNION (PT, ativo, modelo, local)</td><td>1,5 s → ~0,1 s (100 mil PTs)</td></tr>
<tr><td>Quadro</td><td>Página por ids e total à parte</td><td>437 → ~140 ms</td></tr>
<tr><td>Minha área</td><td>Páginas de 200 (<code>GET /permits/mine?pageSize&amp;page</code>), "Carregar mais"; depois só o que mudou</td><td>9 s e 40 MiB → ~1 s e 0,7 MiB (pior caso)</td></tr>
<tr><td>Auditoria</td><td>Leituras na tabela da trilha quando não precisam das colunas da visão</td><td>último evento ~90 → ~1 ms</td></tr>
<tr><td>Modelos</td><td>As sete leituras de uma versão enviadas juntas</td><td>7 esperas → 1</td></tr>
<tr><td>Índices</td><td><code>permit (unit_id, template_id)</code> e <code>(unit_id, version_id)</code> (script <code>2026-12-03-desempenho.sql</code>)</td><td>PTs de um modelo ~4 ms</td></tr>
<tr><td>Consultas de fundo do app</td><td><code>/status</code> a cada 30 s com o fluxo de eventos aberto (5 s sem ele ou com Parar na fila); <code>/session</code> a cada 60 s e no aviso de grupos/pessoas</td><td>~1 020 → ~300 chamadas por hora por aba</td></tr>
</tbody></table>
<h2>API: {len(ops)} operações</h2>
<p>Contrato em <code>ptw-server/api/openapi.yaml</code>, prefixo <code>/api/v1</code>.</p>
<input class="filter" data-target="api-table" placeholder="Filtrar operações (ex.: permits, signatures, templates)">
<table id="api-table" class="compact"><thead><tr><th>Método</th><th>Caminho</th><th>Descrição</th></tr></thead><tbody>{"".join(api_tbl)}</tbody></table>
"""

def table_catalog():
    fk_by = {}
    for f in db["fks"]:
        fk_by.setdefault(f["from"], []).append(f)
    parts = []
    for key, d in db["domains"].items():
        parts.append(f'<h3>{esc(d["title"])}</h3><div class="tables">')
        for t in d["tables"]:
            if t not in db["tables"]: continue
            rows = "".join(
                f'<tr><td><code>{esc(c["col"])}</code>{" <span class=tag>PK</span>" if c["pk"] else ""}{" <span class=tag>gerada</span>" if c["generated"] else ""}</td>'
                f'<td>{esc(c["type"].replace("timestamp with time zone", "timestamptz"))}{"" if c["notnull"] else " <small>nulo</small>"}</td></tr>'
                for c in db["tables"][t])
            refs = ", ".join(sorted({f'<code>{esc(f["to"])}</code>' for f in fk_by.get(t, []) if f["to"] != "unit"}))
            parts.append(f'<details class="tbl"><summary><code>{t}</code> <small>{len(db["tables"][t])} colunas</small></summary>'
                         f'{"<p>Referencia: " + refs + "</p>" if refs else ""}<table class="compact">{rows}</table></details>')
        parts.append("</div>")
    return "".join(parts)

banco = f"""
<h1>Banco de dados</h1>
<p>{len(db['tables'])} tabelas no schema <code>ptw</code>. Toda tabela da unidade tem <code>unit_id</code> e chave <code>(unit_id, id)</code>; as referências são compostas, então nada aponta para outra unidade (omitido nos diagramas). Chaves <code>uuid</code> v7. Os diagramas são gerados do banco real; o detalhe de regras está na referência abaixo (<code>ptw-server/db/MODELO.md</code>).</p>
<div class="subtabs" role="tablist">
{''.join(f'<button type="button" role="tab" data-sub="er-{k}"{" aria-selected=true" if i == 0 else ""}>{esc(d["title"])}</button>' for i, (k, d) in enumerate(db["domains"].items()))}
</div>
{''.join(f'<div class="subpanel" id="er-{k}"{"" if i == 0 else " hidden"}>{svg("er-" + k, "Modelo relacional · " + d["title"])}</div>' for i, (k, d) in enumerate(db["domains"].items()))}
<h2>Catálogo de tabelas</h2>
{table_catalog()}
<h2>Referência do modelo de dados</h2>
<details class="doc"><summary>Abrir <code>MODELO.md</code> completo (tipos, regras, formulário, respostas, atos, erros)</summary><div class="md">{md(modelo_md)}</div></details>
"""

workflows = f"""
<h1>Workflows</h1>
<h2>Ciclo de vida da PT</h2>
<p>O estado muda só quando uma <b>etapa obrigatória</b> é concluída, ou por atos explícitos (enviar, devolver, parar, retomar, cancelar) e pelo relógio (janela vencida → Expirada). <b>Trabalho liberado</b> = PT Ativa, sem parada registrada e dentro da janela.</p>
{svg("wf-estados", "Estados da PT e transições")}
{state_tbl}
<h2>Etapas do Fluxo</h2>
<p>Cinco etapas obrigatórias (podem ser renomeadas, não removidas nem movidas). Etapas livres podem entrar antes da Emissão, entre Emissão e Aceite no campo e entre Aceite no campo e Entrega (SPEC 030). A etapa em curso é sempre a primeira com assinatura obrigatória pendente; com a PT Expirada ou parada sem retomada, a vez passa direto à Entrega.</p>
{svg("wf-etapas", "Etapas obrigatórias e espaços para etapas livres")}
<h2>Assinar uma etapa</h2>
{svg("wf-assinatura", "Sequência de uma assinatura")}
<h2>Login</h2>
{svg("wf-login", "Sequência do login")}
<h2>Modelo de PT: do rascunho à versão ativa</h2>
{svg("wf-modelo", "Ciclo de uma versão de modelo")}
<h2>Importação de modelo</h2>
{svg("wf-importacao", "Importação do formulário da planta")}
<h2>Delegação administrativa</h2>
{svg("wf-delegacao", "Delegação de uma aprovação administrativa")}
<h2>Verificação visual (opcional)</h2>
{svg("wf-visao", "Verificação visual de painéis")}
<h2>Regras que atravessam os fluxos</h2>
<ul>
<li><b>Um equipamento, uma PT aberta</b> (inclui “parte de” em qualquer nível), salvo modelos que “não prendem o equipamento”.</li>
<li><b>Separação de funções:</b> pares de assinaturas que precisam ser de pessoas diferentes; uma assinatura por pessoa em cada etapa e revisão.</li>
<li><b>Devolver</b> cria nova revisão no reenvio e anula as assinaturas anteriores; <b>Retomar</b> anula o Aceite no campo.</li>
<li><b>Prorrogar</b> só em Emitida/Ativa, antes do fim, por quem pode emitir, dentro do prazo máximo do modelo.</li>
<li><b>Opcional por PT:</b> assinaturas com “Obrigatória só quando” uma resposta do formulário.</li>
</ul>
"""

def steps(items):
    return "<ol class='steps'>" + "".join(f"<li><b>{a}</b> {b}</li>" for a, b in items) + "</ol>"

guia = f"""
<h1>Guia do usuário</h1>
<div class="toc">
<a href="#g-menu">Menu</a><a href="#g-cad">Ativos</a><a href="#g-cat">Catálogos</a><a href="#g-pes">Usuários e acessos</a>
<a href="#g-mod">Criar modelo de PT</a><a href="#g-imp">Importar modelo</a><a href="#g-pt">Criar uma PT</a><a href="#g-cond">Conduzir a PT</a>
<a href="#g-del">Delegações</a><a href="#g-aud">Auditoria</a>
</div>
<h2 id="g-menu">O menu</h2>
<table><thead><tr><th>Seção</th><th>Itens</th></tr></thead><tbody>
<tr><td>Operação</td><td><b>Dashboard</b> (sua vez, aguardando, em campo, desabilitados agora) e <b>Solicitações de PT</b> (lista com filtros, inclusive por Status da PT)</td></tr>
<tr><td>Configuração</td><td><b>Ativos</b> (plantas, áreas e equipamentos), <b>Modelos de PT</b>, <b>Catálogos</b>, <b>Integrações</b></td></tr>
<tr><td>Acesso</td><td><b>Grupos SGI</b>, <b>Usuários</b>, <b>Perfis de acesso</b></td></tr>
<tr><td>Governança</td><td><b>Delegações</b>, <b>Auditoria</b></td></tr>
</tbody></table>
<p>O que aparece depende das permissões. A <b>Identidade visual</b> abre pela empresa no topo do menu lateral.</p>

<h2 id="g-cad">Ativos: plantas, áreas e equipamentos</h2>
{steps([("Abrir:", "Configuração › Ativos. A árvore mostra plantas (raiz), áreas e equipamentos; a busca aceita nome, código ou TAG."),
        ("Planta e área:", "crie a planta e, dentro dela, as áreas (com os campos SAP quando houver)."),
        ("Equipamento:", "crie o equipamento na área; para um equipamento dentro de outro, use o equipamento pai (relação “parte de”)."),
        ("QR Code:", "o código do equipamento é o que o QR traz; na Nova PT, ler o QR seleciona o ativo.")])}

<h2 id="g-cat">Catálogos</h2>
<p>Configuração › Catálogos reúne os <b>tipos</b> (de local, de ativo, cargos, tipos de trabalho e <b>Status da PT</b>, com cor) e as <b>listas</b> de opções usadas nos formulários. Item usado não é apagado: é desativado.</p>

<h2 id="g-pes">Usuários e acessos</h2>
{steps([("Usuário:", "Acesso › Usuários › novo. O <b>login</b> deve ser o do diretório (AD)."),
        ("Cargos:", "dê os cargos com escopo (local e abaixo) e validade; são eles que permitem assinar etapas."),
        ("Perfil:", "Acesso › Perfis de acesso: um conjunto nomeado das permissões Cadastro, Modelos, Auditoria e Exportação."),
        ("Grupo:", "Acesso › Grupos SGI: ligue perfis ao grupo e inclua membros. A pessoa recebe as permissões dos perfis.")])}

<h2 id="g-mod">Criar um modelo de PT</h2>
{steps([("Novo modelo:", "Configuração › Modelos de PT › <b>Novo modelo</b>. Nasce a versão 1 em rascunho (selo azul ao lado do título); as alterações salvam ao editar. O painel à direita mostra origem, datas, etapas, assinaturas e formulário."),
        ("Etapas · 1. Escopo:", "a aba <b>Etapas</b> começa pelo <b>Escopo</b>, etapa 1 fixa (não sai nem se move): escolha os tipos de local, de ativo e de trabalho aceitos, o <b>prazo máximo da janela</b> e se a PT <b>reserva o equipamento</b> (“Reservar equipamento para esta PT”: com ela aberta, o equipamento não entra em outra PT). A <b>Descrição da versão</b> fica no painel da versão, editável no lugar."),
        ("Etapas · fluxo:", "a partir da etapa 2, as cinco etapas obrigatórias já vêm prontas (renomeáveis, selo “Obrigatória”, ⓘ explica o papel). O trilho no topo mostra “N etapas”; clique numa etapa para editá-la (nome com o lápis). Use o <b>+</b> entre as etapas para criar etapas livres antes da Emissão, entre Emissão e Aceite no campo, ou entre Aceite no campo e Entrega. Cada etapa livre mostra o estado da PT enquanto ela estiver em curso. Remover uma etapa livre abre uma confirmação; as obrigatórias mostram um cadeado."),
        ("Etapas · Preencher:", "em cada etapa, <b>+ Nova seção</b> e, dentro dela, <b>+ Item</b> (cada item tem “Ver mais”, duplicar e remover): texto, número (unidade, faixa), data, horário, marcação (opções que podem impedir a etapa), verificação (Sim/Não/N.A. ou lista), anexo, documento, pessoa, isolamento, grupo repetível, aviso, verificação visual. Itens podem aparecer só quando outra resposta tiver certo valor."),
        ("Etapas · Assinar:", "em cada etapa, <b>+ Nova assinatura</b>: o significado (“Emite a PT”), quem assina (um ou vários cargos, ou uma pessoa), quantas assinaturas e se é obrigatória sempre ou <b>só quando</b> uma resposta tiver certo valor. Separações garantem pessoas diferentes."),
        ("Status da PT (opcional):", "rótulos do processo do cliente ao chegar e ao concluir cada etapa (não mudam regras)."),
        ("Pré-visualização:", "simule a PT etapa por etapa e veja o que bloqueia."),
        ("Ativar:", "o card à direita mostra <b>Pronta para ativar</b> ou <b>Para ativar, falta:</b> com o que corrigir agrupado por etapa (recolhível); “Ativar versão” leva à etapa da primeira pendência. Pronta, clique <b>Ativar versão</b>, no topo da página, e confirme no balão. A versão anterior é arquivada; PTs novas usam a ativa. <b>Remover rascunho</b> (contorno vermelho) descarta a versão em rascunho."),
        ("Mudar depois:", "<b>Nova versão</b> copia a atual em rascunho; versões ativas e arquivadas não mudam.")])}
<p class="note">Dica para etapas opcionais por PT: um item de marcação “Etapas desta PT” na Solicitação e, em cada etapa livre, a assinatura “Obrigatória só quando” a opção correspondente estiver marcada.</p>

<h2 id="g-imp">Importar um modelo</h2>
{steps([("Gerar o pacote:", "use a skill <code>ptw-modelo-de-formulario</code> sobre o formulário da planta; ela gera o JSON <code>ptw.modelo/1</code> com página e trecho de origem."),
        ("Importar:", "Modelos de PT › <b>Importar modelo</b> (arquivo ou texto colado). O app lista tudo e as pendências antes de criar."),
        ("Revisar e ativar:", "a versão nasce “Sugerida pela importação”, em rascunho; revise e ative."),
        ("Exportar:", "a aba <b>Importar/exportar</b> da versão mostra o pacote; Copiar/Baixar pedem motivo e ficam na trilha.")])}

<h2 id="g-pt">Criar uma PT</h2>
{steps([("Nova PT:", "Operação › Solicitações de PT › <b>Nova PT</b>."),
        ("Modelo, local e ativos:", "escolha o modelo, o local e os ativos na árvore, ou leia o <b>QR Code</b> do equipamento. A árvore é a mesma da Gestão de Ativos: o equipamento que é parte de outro fica abaixo dele e pode ser escolhido (SPEC 035). Só os tipos aceitos pelo modelo têm caixa; um pai de outro tipo aparece desabilitado para levar ao filho, e uma linha diz quantos ativos do local não aparecem e quais tipos o modelo aceita. Se o modelo não aceita o tipo lido pelo QR, o app mostra qual ativo foi lido e o motivo."),
        ("Serviço e janela:", "descreva o serviço e informe início e fim (respeitando o prazo máximo do modelo)."),
        ("Rascunho:", "a PT nasce em Rascunho e salva sozinha. Na faixa da PT, <b>Editar dados</b> muda modelo, local, ativos, janela e equipe enquanto estiver em rascunho ou devolvida."),
        ("Enviar:", "<b>Preencher e enviar a PT</b>: responda os itens da Solicitação e envie. O envio assina a Solicitação, dá o número e prende o equipamento.")])}

<h2 id="g-cond">Conduzir a PT até o encerramento</h2>
<table><thead><tr><th>Ação</th><th>Quem</th><th>Quando</th></tr></thead><tbody>
<tr><td><b>Assinar</b> a etapa da vez, com a rubrica (a cadastrada, um rabisco ou o nome escrito; SPEC 038). Menu da conta › <b>Minha assinatura</b> guarda a rubrica</td><td>Quem tem o cargo da assinatura no local (ou a pessoa indicada)</td><td>Quando a etapa é a atual e o formulário dela está completo e sem bloqueios</td></tr>
<tr><td><b>Devolver</b> com motivo</td><td>Quem pode assinar a etapa em curso (não o solicitante)</td><td>Em análise</td></tr>
<tr><td><b>Prorrogar</b> a janela</td><td>Quem pode emitir</td><td>Emitida ou Ativa, antes do fim</td></tr>
<tr><td><b>Parar</b> / <b>Retomar</b></td><td>Qualquer pessoa com login para parar; quem pode emitir para retomar</td><td>Parar anula a liberação; retomar exige novo Aceite no campo</td></tr>
<tr><td><b>Entregar</b></td><td>Quem executou</td><td>Ao fim do trabalho, ou com a PT Expirada/parada sem retomada</td></tr>
<tr><td><b>Aceite da área</b></td><td>Responsável da área</td><td>Depois da Entrega; encerra a PT e libera o equipamento</td></tr>
</tbody></table>

<h2 id="g-del">Delegações</h2>
<p>Governança › Delegações › <b>Nova delegação</b>: delegante, delegado, período (até 7 dias), planta, aprovação (ou todas as aprovações administrativas nominais) e motivo. Agendada pode ser editada; ativa só revogada. Só vale para aprovações marcadas como delegáveis em etapas livres; etapas técnicas não se delegam.</p>

<h2 id="g-aud">Auditoria</h2>
<p>Governança › Auditoria mostra a situação da cadeia (“Cadeia íntegra”), eventos por grupo (Alterações, Acessos, Sessão e sistema, Negadas) e o detalhe de cada evento. A exportação pede motivo e gera arquivo verificável. O Histórico de cada PT lê a mesma trilha.</p>
"""

requisitos = f"""
<h1>Requisitos</h1>
<h2>Propósito</h2>
<p>Sistema de permissão de trabalho executado pela própria planta, no servidor e na rede interna, sem depender de internet; o mesmo pacote roda em equipamento portátil. Cobre solicitação, análise de riscos e controles, emissão, aceite no campo, acompanhamento, parada, entrega e encerramento.</p>
<h2>Princípios</h2>
<ul>
<li>A autorização atual para trabalhar deve ser inequívoca.</li>
<li>O fluxo deve ser curto, preservando separação de funções e verificações de segurança.</li>
<li>A planta configura o processo sem enfraquecer a integridade dos registros.</li>
<li>O sistema funciona e pode ser recuperado localmente, sem nuvem.</li>
<li>IA só sugere e cita a fonte: nunca assina, muda estado, responde item de segurança ou libera trabalho.</li>
</ul>
<h2>Requisitos funcionais</h2>
<table><thead><tr><th>Id</th><th>Requisito</th><th>Onde</th></tr></thead><tbody>
<tr><td>RF01</td><td>Cadastro hierárquico de plantas, áreas e equipamentos, com relação “parte de” e campos SAP</td><td>Ativos · SPEC 004, 017</td></tr>
<tr><td>RF02</td><td>Catálogos configuráveis (tipos de local, ativo, cargo, trabalho, Status da PT) e listas de opções</td><td>Catálogos · SPEC 005, 006, 024, 025</td></tr>
<tr><td>RF03</td><td>Pessoas com login do diretório, cargos com escopo e validade; grupos e perfis de acesso</td><td>Acesso · SPEC 002, 007</td></tr>
<tr><td>RF04</td><td>Modelos de PT versionados: escopo, etapas, formulário com 13 tipos de item, assinaturas condicionais, separações</td><td>Modelos · SPEC 012, 013, 027, 030</td></tr>
<tr><td>RF05</td><td>Importação e exportação de modelos no formato <code>ptw.modelo/1</code>, com origem por página e trecho</td><td>Modelos</td></tr>
<tr><td>RF06</td><td>Criação de PT com seleção de local/ativos em árvore (pai e filhos “parte de”) ou por QR Code, rascunho com salvamento automático</td><td>Nova PT · SPEC 014, 015, 017, 018, 019, 028, 035</td></tr>
<tr><td>RF07</td><td>Condução da PT por etapas com assinatura, devolução, prorrogação, parada/retomada, entrega e encerramento</td><td>PT · SPEC 008, 023, 029</td></tr>
<tr><td>RF08</td><td>Dashboard pessoal (Minha área paginada) e lista de solicitações com filtros e Status da PT</td><td>Operação · SPEC 001, 011, 016, 034</td></tr>
<tr><td>RF09</td><td>Delegação administrativa nominal, com período e escopo</td><td>Delegações · SPEC 003</td></tr>
<tr><td>RF10</td><td>Auditoria consultável, verificável e exportável; histórico por PT</td><td>Auditoria</td></tr>
<tr><td>RF11</td><td>Identidade visual da planta (nome, logotipo, cores) sem mudar as cores de estado</td><td>Identidade</td></tr>
<tr><td>RF12</td><td>Verificação visual de painéis por foto, opcional e com provedor trocável</td><td>SPEC 020</td></tr>
</tbody></table>
<h2>Requisitos não funcionais</h2>
<table><thead><tr><th>Id</th><th>Requisito</th></tr></thead><tbody>
<tr><td>RNF01</td><td>Execução local (Docker Compose) sem internet; homologação hospedada (Vercel + Supabase)</td></tr>
<tr><td>RNF02</td><td>Trilha SHA-256 encadeada, imutável, com âncora diária assinada e retenção mínima de 5 anos</td></tr>
<tr><td>RNF03</td><td>Login LDAP/AD com TLS verificado; senha nunca armazenada; sessão com expiração absoluta e por inatividade</td></tr>
<tr><td>RNF04</td><td>Isolamento por unidade (RLS) e regras de negócio no banco</td></tr>
<tr><td>RNF05</td><td>Backup com manifesto assinado e restauração de prova</td></tr>
<tr><td>RNF06</td><td>Interface responsiva (390 a 1440 px), acessível (teclado, leitores de tela), padrão SGI Forces</td></tr>
<tr><td>RNF07</td><td>Várias instâncias da API sem duplicar o trabalho periódico (SPEC 021); sincronização entre abas por eventos</td></tr>
<tr><td>RNF08</td><td>Escritas idempotentes e concorrência otimista (If-Match)</td></tr>
<tr><td>RNF09</td><td>Desempenho: uma transação por requisição, respostas paginadas (Quadro, Minha área), busca indexada e consultas de fundo espaçadas (SPEC 034)</td></tr>
</tbody></table>
<h2>Regras de negócio e códigos de recusa</h2>
<div class="md">{md(err_tbl)}</div>
"""

def spec_row(name, title, status, date, kind, text, prefix):
    sid = prefix + re.sub(r"[^a-z0-9]+", "-", name.lower())
    badge = {"ok": "Executada", "wip": "Em execução", "pending": "Pendente"}[kind]
    return (f'<details class="spec" id="{sid}" data-kind="{kind}"><summary><span class="b b-{kind}">{badge}</span>'
            f'<span class="st">{esc(title)}</span><small>{esc(date)}</small></summary>'
            f'<p class="status">{esc(status)}</p><div class="md">{md(text)}</div></details>')

specs_html = f"""
<h1>Specs e mudanças</h1>
<div class="toolbar">
<input class="filter-specs" placeholder="Buscar nas specs (título e texto)">
<label><input type="checkbox" class="only-pending"> Só pendentes</label>
</div>
<h2>Specs do produto ({len(specs)})</h2>
<p>Cada spec traz problema, proposta, critérios de aceite e, quando executada, os resultados. Status: {sum(1 for s in specs if s[4] == 'ok')} executadas, {sum(1 for s in specs if s[4] == 'wip')} em execução, {sum(1 for s in specs if s[4] == 'pending')} pendentes ou propostas.</p>
<div class="spec-list">{''.join(spec_row(*s, prefix='s-') for s in specs)}</div>
<h2>Publicações ({len(rels)})</h2>
<p>Notas de publicação em <code>deploy/releases/</code>. As marcadas com SQL precisam do script no banco antes do push.</p>
<div class="spec-list">{''.join(
    f'<details class="spec"><summary><span class="b {"b-sql" if sql else "b-none"}">{"SQL" if sql else "sem SQL"}</span><span class="st">{esc(title)}</span><small>{esc(name[:10])}</small></summary><div class="md">{md(t)}</div></details>'
    for name, title, sql, t in reversed(rels))}</div>
{"<p>Scripts avulsos: " + ", ".join(f"<code>{esc(x)}</code>" for x in extra_sql) + ".</p>" if extra_sql else ""}
<h2>Especificações da fábrica ({len(fab)})</h2>
<p>Trabalho anterior às specs numeradas: integração com o SGI Forces, otimização de carregamento e publicação NR-10 (<code>fabrica/specs/</code>).</p>
<div class="spec-list">{''.join(spec_row(*s, prefix='f-') for s in fab)}</div>
"""

TABS = [("inicio", "Início", home), ("acessos", "Acessos", acessos), ("arquitetura", "Arquitetura", arquitetura),
        ("banco", "Banco de dados", banco), ("workflows", "Workflows", workflows), ("guia", "Guia do usuário", guia),
        ("requisitos", "Requisitos", requisitos), ("specs", "Specs e mudanças", specs_html)]

CSS = open(f"{G}/style.css").read()
JS = open(f"{G}/app.js").read()
page = f"""<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>PTW · Guia do projeto</title><style>{CSS}</style></head>
<body>
<header class="top"><div class="brand"><span class="logo">PT</span><div><b>PTW · Guia do projeto</b><small>Guia, arquitetura e requisitos · {TODAY}</small></div></div>
<input id="q" type="search" placeholder="Buscar em todo o guia" aria-label="Buscar em todo o guia"></header>
<nav class="tabs" role="tablist">{''.join(f'<a role="tab" href="#{k}" data-tab="{k}">{esc(lbl)}</a>' for k, lbl, _ in TABS)}</nav>
<main>{''.join(f'<section class="panel" id="p-{k}" data-tab="{k}" hidden>{body}</section>' for k, _, body in TABS)}
<section class="panel" id="p-busca" hidden><h1>Resultados</h1><ol id="results"></ol></section></main>
<dialog id="zoom"><button type="button" class="close">Fechar</button><div class="zoombox"><img alt=""></div></dialog>
<script>{JS}</script></body></html>"""
os.makedirs(os.path.dirname(OUT), exist_ok=True)
open(OUT, "w", encoding="utf-8").write(page)
print(OUT, round(len(page) / 1024), "KiB")

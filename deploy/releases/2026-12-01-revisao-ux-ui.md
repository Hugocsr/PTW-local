# Publicação: Revisão de UI/UX (SPEC 022)

- **Pré-requisito:** banco com `2026-11-30-minuto-do-sistema.sql`.
- **Conteúdo:**
  - nova interface (fonte Noto Sans embutida, azul da marca, barra lateral com logo Permit One e bloco da empresa, menu reorganizado, breadcrumb, tabelas, tela do modelo, Testar, Configurações da empresa com novos templates de cor);
  - sistema de idiomas no código, com o seletor desligado: o app fica em português;
  - login com a marca da planta e "Permit One" no rodapé; selo "Demonstração" quando cabe;
  - troca do delegante numa delegação agendada (SPEC 003);
  - token do fornecedor aceito com ou sem "Bearer";
  - Storybook para documentar os componentes (não entra na imagem).
- **Banco hospedado (Supabase):** rodar `2026-12-01-revisao-ux-ui.sql` **antes** do push (guarda da delegação e permissão da API). Não altera dados e pode rodar de novo.
- **Local (Docker):** o esquema não mudou, então não precisa recriar o banco. Basta reconstruir: `docker compose -f compose.yaml -f compose.ldap-test.yaml up -d --build --wait`.
- **Dependências do app:** `package.json` e `package-lock.json` mudaram (fonte e Storybook). O Docker e a Vercel instalam sozinhos; no seu ambiente de desenvolvimento, rode `npm ci` em `ptw-mockup-v2`.
- **Conferir:**
  - login com o nome e o logo da planta;
  - menu com Ativos, Modelos, Catálogos e Integrações em Configuração;
  - a empresa no topo da barra lateral abre as Configurações da empresa;
  - salvar a identidade com a API funciona;
  - editar uma delegação agendada permite trocar o delegante;
  - nenhum seletor de idioma aparece.

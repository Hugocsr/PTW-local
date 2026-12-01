# SPEC 024 · Esconder o catálogo "Relações"

Status: **Executada** (01/12/2026)

## Contexto

Em Configuração › Catálogos aparece "Relações" (ex.: "é parte de"). A família precisa continuar existindo: "é parte de" define o aninhamento de equipamentos e a trava "um equipamento, uma PT aberta". A pessoa não precisa editá-la.

## Decisões

| # | Decisão |
|---|---------|
| D1 | O catálogo Relações sai da lista, da busca de catálogos, do contador e do texto do cabeçalho de Catálogos. |
| D2 | `#catalogos/relacoes` (links antigos, favoritos) abre Tipos de local, como qualquer catálogo inexistente. |
| D3 | Nada muda em dados, API ou banco: `type_def` da família `relationKinds`, as relações entre equipamentos e as regras continuam iguais. A Gestão de Ativos continua mostrando e escolhendo as relações existentes. |
| D4 | A busca Ctrl+K não usa mais "relações" como palavra-chave de Catálogos. |
| D5 | Para voltar a mostrar: tirar `hidden: true` de `relacoes` em `core/catalogs.ts`. |

## Implementação

- `ptw-mockup-v2/src/core/catalogs.ts`: `TypeCatalog.hidden`, `relacoes` com `hidden: true`, `VISIBLE_TYPE_CATALOGS`; `catalogOf` e `typeCatalog` só aceitam os visíveis.
- `components/registry/Catalogs/CatalogsView.tsx`: lista, busca e total usam `VISIBLE_TYPE_CATALOGS`; texto do cabeçalho sem "relações".
- `core/i18n/registry-catalogs.ts` (`cat.pageMeta` pt/en) e `components/shell/nav.ts` (palavras-chave).
- `core/catalogs.test.ts`: novos casos (rota antiga cai em Tipos de local, catálogo escondido, família mantida).
- `DESIGN.md`: nota em Catálogos e na busca Ctrl+K.

## Verificação

`tsc -b` e `eslint src` limpos; 52 arquivos e 506 testes passando. Captura no modo demonstração: Catálogos mostra Tipos de local, Tipos de ativo, Tipos de trabalho e Cargos; `#catalogos/relacoes` abre Tipos de local.

Sem script do Supabase.

# Guia do projeto (gerador)

`../guia-do-projeto.html` é gerado por `build_guia.py` a partir do repositório: specs, notas de publicação,
`ptw-server/db/MODELO.md`, `openapi.yaml`, textos de estado do app e os diagramas desta pasta. É um arquivo só, sem rede.

## Atualizar o HTML

```sh
pip install markdown pyyaml
python3 docs/tools/build_guia.py
```

Isso basta quando mudam specs, publicações, a API ou os textos. Os diagramas (`svg/`) e o catálogo de tabelas (`db.json`)
são reaproveitados.

## Quando o banco muda

Com um banco carregado com `ptw-server/db/schema` (variáveis `PGHOST`, `PGPORT`, `PGUSER` do `psql`):

```sh
python3 docs/tools/er.py <nome-do-banco>                      # refaz mmd/er-*.mmd e db.json
for f in docs/tools/mmd/*.mmd; do
  npx -y @mermaid-js/mermaid-cli -i "$f" -o "docs/tools/svg/$(basename "${f%.mmd}").svg" -c docs/tools/mmd/config.json -b white
done
python3 docs/tools/build_guia.py
```

Os fluxos (`mmd/wf-*.mmd`) são escritos à mão: edite e gere de novo com o mesmo comando do Mermaid.
O guia não guarda senhas: elas ficam nos segredos do ambiente.

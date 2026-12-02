"""Gera diagramas ER (Mermaid) por domínio a partir de um banco carregado com db/schema, e um JSON com tabelas/colunas."""
import json, os, subprocess, sys, re
HERE = os.path.dirname(os.path.abspath(__file__))

# Uso: python3 er.py <banco>  (um banco com o esquema de ptw-server/db/schema; conexão pelas variáveis PG* do psql)
DB = sys.argv[1] if len(sys.argv) > 1 else "ptw"
def q(sql):
    out = subprocess.run(["psql", "-d", DB, "-At", "-F", "\x1f", "-c", sql],
                         capture_output=True, text=True, check=True).stdout
    return [l.split("\x1f") for l in out.splitlines() if l]

DOMAINS = {
    "cadastro": ("Cadastro", "unit type_def location asset asset_location asset_relation asset_part person person_role option_list option_item".split()),
    "modelos": ("Modelos de PT", "retention_class template template_version version_location_type version_asset_type version_work_type stage stage_status sign_slot separation form_snapshot".split()),
    "pt": ("Permissão de Trabalho", "permit_counter permit permit_extension permit_asset permit_team permit_answer blob attachment permit_revision signature permit_revalidation visual_analysis visual_review unit_integration".split()),
    "governanca": ("Governança e identidade", "person_group person_group_member access_profile person_group_profile person_group_scope delegation appearance appearance_asset".split()),
    "auditoria": ("Auditoria, sessão e sistema", "audit_event audit_head audit_anchor audit_export audit_archive audit_partition schema_info api_session login_attempt system_tick api_idempotency".split()),
}

cols = q("""select c.relname, a.attname, format_type(a.atttypid, a.atttypmod), a.attnotnull,
  coalesce((select true from pg_index i where i.indrelid = c.oid and i.indisprimary and a.attnum = any(i.indkey)), false),
  coalesce(col_description(c.oid, a.attnum), '')
  from pg_class c join pg_attribute a on a.attrelid = c.oid
  where c.relnamespace = 'ptw'::regnamespace and c.relkind in ('r','p') and a.attnum > 0 and not a.attisdropped
    and c.relname not like 'audit_event\\_%'
  order by c.relname, a.attnum""")
fks = q("""select c.conrelid::regclass::text, c.confrelid::regclass::text,
  (select string_agg(a.attname, ',' order by u.i) from unnest(c.conkey) with ordinality u(k, i) join pg_attribute a on a.attrelid = c.conrelid and a.attnum = u.k),
  c.confdeltype
  from pg_constraint c where c.contype = 'f' and c.connamespace = 'ptw'::regnamespace and c.conrelid::regclass::text not like 'ptw.audit_event\\_%'""")
gen = {r[0] + "." + r[1] for r in q("""select c.relname, a.attname from pg_class c join pg_attribute a on a.attrelid = c.oid
  where c.relnamespace = 'ptw'::regnamespace and a.attgenerated <> ''""")}

tables = {}
for t, c, typ, nn, pk, desc in cols:
    tables.setdefault(t, []).append({"col": c, "type": typ, "notnull": nn == "t", "pk": pk == "t", "generated": f"{t}.{c}" in gen})
fk_list = []
for child, parent, ccols, deltype in fks:
    child = child.replace("ptw.", ""); parent = parent.replace("ptw.", "")
    fk_list.append({"from": child, "to": parent, "cols": ccols.split(","), "cascade": deltype == "c"})
fkcols = {(f["from"], c) for f in fk_list for c in f["cols"] if c != "unit_id"}

def short(typ):
    typ = typ.replace("timestamp with time zone", "timestamptz").replace("character varying", "varchar")
    typ = re.sub(r"^ptw\.", "", typ)
    return re.sub(r"[^A-Za-z0-9_]", "_", typ).strip("_") or "x"

out = {}
for key, (title, names) in DOMAINS.items():
    lines = ["erDiagram"]
    shown = set(names)
    stubs = set()
    rels = []
    for f in fk_list:
        if f["to"] == "unit" and key != "cadastro":
            continue
        if f["from"] in shown:
            if f["to"] not in shown: stubs.add(f["to"])
            label = ",".join(c for c in f["cols"] if c != "unit_id") or "unidade"
            rels.append(f'    {f["to"]} ||--o{{ {f["from"]} : "{label}"')
    for t in names:
        if t not in tables: continue
        lines.append(f"    {t} {{")
        for c in tables[t]:
            if c["col"] == "unit_id" and t != "unit": continue
            mark = []
            if c["pk"]: mark.append("PK")
            if (t, c["col"]) in fkcols: mark.append("FK")
            lines.append(f'        {short(c["type"])} {c["col"]}' + (" " + ",".join(mark) if mark else ""))
        lines.append("    }")
    for s in sorted(stubs):
        lines.append(f"    {s} {{\n        ref outro_dominio\n    }}")
    lines += sorted(set(rels))
    open(os.path.join(HERE, "mmd", f"er-{key}.mmd"), "w").write("\n".join(lines) + "\n")
    out[key] = {"title": title, "tables": names}

json.dump({"tables": tables, "fks": fk_list, "domains": out}, open(os.path.join(HERE, "db.json"), "w"), ensure_ascii=False)
print("ok", len(tables), "tabelas", len(fk_list), "FKs")

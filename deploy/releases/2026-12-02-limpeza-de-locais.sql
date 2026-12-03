-- Limpeza de locais do ambiente de TESTE/PREVIEW (02/12/2026), depois de 2026-12-02-limpeza-de-dados.sql.
-- Remove as plantas "Base fictícia Actemium - homologação" e "Hugo Galpão" com tudo o que está abaixo delas
-- (áreas e subáreas). Para não deixar nada apontando para o vazio, saem também, SÓ nesses locais:
--   - os cargos de pessoas com escopo neles (o vínculo pessoa + cargo + local; a pessoa e o cargo ficam);
--   - as plantas de grupos que apontam para eles (o grupo fica);
--   - as delegações com escopo neles.
-- Nada é trocado por "toda a unidade": escopo removido nunca vira acesso mais amplo.
-- Se ainda houver PT ou ativo nesses locais (rode antes a limpeza de dados), nada é apagado.
-- A trilha de auditoria registra cada exclusão e ganha um evento "sistema.limpeza.locais".
--
-- Rodar como dono (postgres do Supabase), no SQL Editor, em TRÊS etapas (selecione o trecho e rode):
--   ETAPA 1 (só leitura): confira o que sai.
--   ETAPA 2: a limpeza, num comando único (bloco "do"): ou tudo acontece, ou nada.
--   ETAPA 3 (só leitura): o resultado.


-- =====================================================================================================
-- ETAPA 1: conferir (só leitura). Rode sozinha.
-- =====================================================================================================
with raiz as (
  select l.unit_id, l.path from ptw.location l
   where l.parent_id is null
     and (l.name ilike 'Base fictícia Actemium%homologação' or lower(btrim(l.name)) = 'hugo galpão')),
alvo as (
  select l.* from ptw.location l join raiz r on r.unit_id = l.unit_id and l.path <@ r.path)
select 'Local removido' as o_que, repeat('  ', nlevel(a.path) - 1) || a.name as detalhe from alvo a
union all select 'Cargo de pessoa com escopo nesses locais', count(*)::text
  from ptw.person_role p join alvo a on a.unit_id = p.unit_id and a.id = p.scope_location_id
union all select 'Planta de grupo', count(*)::text
  from ptw.person_group_scope g join alvo a on a.unit_id = g.unit_id and a.id = g.location_id
union all select 'Delegação com escopo nesses locais', count(*)::text
  from ptw.delegation d join alvo a on a.unit_id = d.unit_id and a.id = d.scope_location_id
union all select 'PTs nesses locais (precisa ser 0)', count(*)::text
  from ptw.permit p join alvo a on a.unit_id = p.unit_id and a.id = p.location_id
union all select 'Ativos nesses locais (precisa ser 0)', count(*)::text
  from ptw.asset_location x join alvo a on a.unit_id = x.unit_id and a.id = x.location_id;


-- =====================================================================================================
-- ETAPA 2: limpar. Rode SÓ este bloco (de "do $locais$" até "$locais$;").
-- =====================================================================================================
do $locais$
declare
  n integer; gat record; contagem jsonb; u record; nomes text;
begin
  perform set_config('lock_timeout', '10s', true);

  create temp table limpeza_alvo on commit drop as
    select l.unit_id, l.id, l.name, nlevel(l.path) as nivel
      from ptw.location l
      join ptw.location r on r.unit_id = l.unit_id and l.path <@ r.path
     where r.parent_id is null
       and (r.name ilike 'Base fictícia Actemium%homologação' or lower(btrim(r.name)) = 'hugo galpão');

  select count(*), string_agg(name, ', ') into n, nomes from limpeza_alvo where nivel = 1;
  if n <> 2 then
    raise exception 'Limpeza cancelada: esperava as 2 plantas (Base fictícia Actemium - homologação e Hugo Galpão), encontrei %: %', n, coalesce(nomes, 'nenhuma');
  end if;
  if exists (select 1 from ptw.permit p join limpeza_alvo a on a.unit_id = p.unit_id and a.id = p.location_id) then
    raise exception 'Limpeza cancelada: ainda há PT nesses locais (rode antes 2026-12-02-limpeza-de-dados.sql)';
  end if;
  if exists (select 1 from ptw.asset_location x join limpeza_alvo a on a.unit_id = x.unit_id and a.id = x.location_id) then
    raise exception 'Limpeza cancelada: ainda há ativo nesses locais (rode antes 2026-12-02-limpeza-de-dados.sql)';
  end if;

  select jsonb_object_agg(u2.id, jsonb_build_object(
      'locais', (select count(*) from limpeza_alvo a where a.unit_id = u2.id),
      'plantas', (select coalesce(jsonb_agg(a.name order by a.name), '[]') from limpeza_alvo a where a.unit_id = u2.id and a.nivel = 1),
      'cargos_com_escopo', (select count(*) from ptw.person_role p join limpeza_alvo a on a.unit_id = p.unit_id and a.id = p.scope_location_id where p.unit_id = u2.id),
      'plantas_de_grupo', (select count(*) from ptw.person_group_scope s join limpeza_alvo a on a.unit_id = s.unit_id and a.id = s.location_id where s.unit_id = u2.id),
      'delegacoes', (select count(*) from ptw.delegation d join limpeza_alvo a on a.unit_id = d.unit_id and a.id = d.scope_location_id where d.unit_id = u2.id)))
    into contagem from ptw.unit u2;

  -- Guardas de exclusão (quem pode remover, pela sessão da API) desligadas só durante este comando; os gatilhos
  -- da auditoria continuam ligados. ALTER TABLE … DISABLE TRIGGER é transacional e o bloco as religa no fim.
  create temp table limpeza_gatilhos on commit drop as
    select t.tgrelid::regclass as tabela, t.tgname as nome
      from pg_trigger t
     where not t.tgisinternal and t.tgenabled <> 'D' and (t.tgtype & 8) <> 0
       and not ptw.audit_protected_trigger(t.tgname)
       and t.tgrelid in ('ptw.location'::regclass, 'ptw.person_role'::regclass, 'ptw.person_group_scope'::regclass, 'ptw.delegation'::regclass);
  for gat in select * from limpeza_gatilhos loop
    execute format('alter table %s disable trigger %I', gat.tabela, gat.nome);
  end loop;

  delete from ptw.delegation d using limpeza_alvo a where a.unit_id = d.unit_id and a.id = d.scope_location_id;
  delete from ptw.person_group_scope s using limpeza_alvo a where a.unit_id = s.unit_id and a.id = s.location_id;
  delete from ptw.person_role p using limpeza_alvo a where a.unit_id = p.unit_id and a.id = p.scope_location_id;
  -- A árvore inteira num comando só (a chave do pai é conferida no fim do comando).
  delete from ptw.location l using limpeza_alvo a where a.unit_id = l.unit_id and a.id = l.id;

  for gat in select * from limpeza_gatilhos loop
    execute format('alter table %s enable trigger %I', gat.tabela, gat.nome);
  end loop;

  for u in select id from ptw.unit loop
    if (contagem -> u.id::text ->> 'locais')::int > 0 then
      perform ptw.audit_system('sistema.limpeza.locais',
        'Limpeza de locais de teste: ' || (select string_agg(x, ', ') from jsonb_array_elements_text(contagem -> u.id::text -> 'plantas') x),
        contagem -> u.id::text, u.id);
    end if;
  end loop;
  raise notice 'Locais removidos: %', contagem;
end
$locais$;


-- =====================================================================================================
-- ETAPA 3: resultado (só leitura).
-- =====================================================================================================
select e.at, e.text, e.data
  from ptw.audit_event e
 where e.action = 'sistema.limpeza.locais'
 order by e.seq desc
 limit 5;

-- Limpeza de dados do ambiente de TESTE/PREVIEW (02/12/2026).
-- Remove TODAS as PTs, TODOS os ativos e todos os modelos de PT, exceto "Inspeção detalhada painel MT PA4 (4045-QD-001)".
-- Ficam: unidades, locais, tipos e catálogos, listas, pessoas, usuários, cargos, grupos, perfis, aparência,
-- delegações (menos as que apontam para uma aprovação de modelo removido) e TODA a trilha de auditoria.
--
-- NÃO RODE EM PRODUÇÃO. Assinaturas, revisões, anexos, prorrogações e revalidações são registros só de inclusão:
-- a ETAPA 2 desliga essas travas (ALTER TABLE … DISABLE TRIGGER) só durante o próprio comando e as religa no fim.
-- A trilha de auditoria não é tocada: os gatilhos dela continuam ligados (cada exclusão e o liga/desliga das
-- travas ficam registrados) e ela ganha um evento "sistema.limpeza.dados" por unidade com as contagens.
--
-- Rodar como dono (postgres do Supabase), no SQL Editor, em TRÊS etapas (selecione o trecho e rode):
--   ETAPA 1 (só leitura): confira o que sai e o que fica.
--   ETAPA 2: a limpeza, num comando único (bloco "do"): ou tudo acontece, ou nada. Se o modelo a manter não
--            for encontrado exatamente uma vez, nada é apagado. Rodar de novo não faz mal.
--   ETAPA 3 (só leitura): o resultado, lido do evento de auditoria que a ETAPA 2 grava.
-- Os arquivos dos anexos (object_key) ficam no armazenamento: a ETAPA 3 lista as chaves, para apagar lá se quiser.


-- =====================================================================================================
-- ETAPA 1: conferir (só leitura). Rode sozinha.
-- =====================================================================================================
select 'Modelo mantido' as o_que, t.name as detalhe, (select count(*) from ptw.template_version v where v.unit_id = t.unit_id and v.template_id = t.id)::text || ' versão(ões)' as qtd
  from ptw.template t where t.name ilike 'Inspeção detalhada painel MT PA4%'
union all
select 'Modelo removido', t.name, (select count(*) from ptw.template_version v where v.unit_id = t.unit_id and v.template_id = t.id)::text || ' versão(ões)'
  from ptw.template t where t.name not ilike 'Inspeção detalhada painel MT PA4%'
union all select 'PTs removidas', null, count(*)::text from ptw.permit
union all select 'Assinaturas removidas', null, count(*)::text from ptw.signature
union all select 'Anexos removidos', null, count(*)::text from ptw.attachment
union all select 'Ativos removidos', null, count(*)::text from ptw.asset
union all
select 'Delegações removidas (aprovação de modelo removido)', null, count(*)::text
  from ptw.delegation d join ptw.sign_slot s on s.unit_id = d.unit_id and s.id = d.slot_id
  join ptw.template_version v on v.unit_id = s.unit_id and v.id = s.version_id
  join ptw.template t on t.unit_id = v.unit_id and t.id = v.template_id
 where t.name not ilike 'Inspeção detalhada painel MT PA4%';




-- =====================================================================================================
-- ETAPA 2: limpar. Rode SÓ este bloco (de "do $limpeza$" até "$limpeza$;"). É um comando único: ou tudo
-- acontece, ou nada (o SQL Editor do Supabase confirma comando a comando, por isso a limpeza não depende
-- de begin/commit nem de tabela temporária entre comandos).
-- =====================================================================================================
do $limpeza$
declare
  manter_unit uuid; manter_id uuid; n integer;
  contagem jsonb; arquivos jsonb; u record;
  c record; gat record; liga text; cheio text; m bigint; bad text := '';
begin
  perform set_config('lock_timeout', '10s', true);

  -- 0) O modelo a manter: exatamente um, ou nada acontece.
  select count(*) into n from ptw.template where name ilike 'Inspeção detalhada painel MT PA4%';
  if n <> 1 then
    raise exception 'Limpeza cancelada: esperava 1 modelo "Inspeção detalhada painel MT PA4…", encontrei %', n;
  end if;
  select unit_id, id into manter_unit, manter_id from ptw.template where name ilike 'Inspeção detalhada painel MT PA4%';

  -- O que sai, calculado antes de apagar (tabelas temporárias que somem ao fim deste comando).
  create temp table limpeza_versoes on commit drop as
    select v.unit_id, v.id from ptw.template_version v where not (v.unit_id = manter_unit and v.template_id = manter_id);
  create temp table limpeza_slots on commit drop as
    select s.unit_id, s.id from ptw.sign_slot s join limpeza_versoes v on v.unit_id = s.unit_id and v.id = s.version_id;
  create temp table limpeza_blobs on commit drop as
    select distinct unit_id, sha256 from (
      select unit_id, sha256 from ptw.attachment
      union all select unit_id, preview_sha256 from ptw.attachment where preview_sha256 is not null
      union all select unit_id, sent_sha256 from ptw.visual_analysis) b;
  select jsonb_object_agg(u2.id, (select coalesce(jsonb_agg(b.object_key order by b.object_key), '[]')
      from ptw.blob b join limpeza_blobs x on x.unit_id = b.unit_id and x.sha256 = b.sha256 where b.unit_id = u2.id))
    into arquivos from ptw.unit u2;
  select jsonb_object_agg(u2.id, jsonb_build_object(
      'pts', (select count(*) from ptw.permit p where p.unit_id = u2.id),
      'assinaturas', (select count(*) from ptw.signature g where g.unit_id = u2.id),
      'anexos', (select count(*) from ptw.attachment a where a.unit_id = u2.id),
      'ativos', (select count(*) from ptw.asset a where a.unit_id = u2.id),
      'modelos', (select count(*) from ptw.template t where t.unit_id = u2.id and not (t.unit_id = manter_unit and t.id = manter_id)),
      'delegacoes', (select count(*) from ptw.delegation d join limpeza_slots s on s.unit_id = d.unit_id and s.id = d.slot_id where d.unit_id = u2.id)))
    into contagem from ptw.unit u2;

  -- Travas de "só inclusão" e guardas de exclusão desligadas só durante este comando: ALTER TABLE … DISABLE
  -- TRIGGER é transacional (um erro desfaz e as religa) e o bloco as religa no fim. Os gatilhos da auditoria
  -- (audit_row e os protegidos) continuam ligados: cada exclusão fica registrada na trilha.
  create temp table limpeza_gatilhos on commit drop as
    select t.tgrelid::regclass as tabela, t.tgname as nome
      from pg_trigger t
     where not t.tgisinternal and t.tgenabled <> 'D' and (t.tgtype & 8) <> 0
       and not ptw.audit_protected_trigger(t.tgname)
       and t.tgrelid in ('ptw.permit'::regclass, 'ptw.permit_answer'::regclass, 'ptw.permit_team'::regclass, 'ptw.permit_asset'::regclass,
                         'ptw.permit_extension'::regclass, 'ptw.permit_revalidation'::regclass, 'ptw.permit_revision'::regclass,
                         'ptw.signature'::regclass, 'ptw.attachment'::regclass, 'ptw.blob'::regclass, 'ptw.form_snapshot'::regclass,
                         'ptw.visual_analysis'::regclass, 'ptw.visual_review'::regclass,
                         'ptw.asset'::regclass, 'ptw.asset_part'::regclass, 'ptw.asset_relation'::regclass, 'ptw.asset_location'::regclass,
                         'ptw.delegation'::regclass, 'ptw.template'::regclass, 'ptw.template_version'::regclass, 'ptw.stage'::regclass,
                         'ptw.sign_slot'::regclass, 'ptw.stage_status'::regclass, 'ptw.separation'::regclass,
                         'ptw.version_location_type'::regclass, 'ptw.version_asset_type'::regclass, 'ptw.version_work_type'::regclass);
  for gat in select * from limpeza_gatilhos loop
    execute format('alter table %s disable trigger %I', gat.tabela, gat.nome);
  end loop;

  -- 1) PTs e tudo o que pende delas.
  delete from ptw.visual_review;
  delete from ptw.visual_analysis;
  delete from ptw.permit_revalidation;
  delete from ptw.permit_extension;
  delete from ptw.signature;
  delete from ptw.attachment;
  delete from ptw.permit_answer;
  delete from ptw.permit_team;
  delete from ptw.permit_asset;
  delete from ptw.permit_revision;
  delete from ptw.permit;
  delete from ptw.form_snapshot;
  delete from ptw.blob b using limpeza_blobs x where x.unit_id = b.unit_id and x.sha256 = b.sha256;

  -- 2) Ativos.
  delete from ptw.asset_part;
  delete from ptw.asset_relation;
  delete from ptw.asset_location;
  delete from ptw.asset;

  -- 3) Delegações que apontam para aprovações dos modelos removidos (as gerais e as do modelo mantido ficam).
  delete from ptw.delegation d using limpeza_slots s where s.unit_id = d.unit_id and s.id = d.slot_id;

  -- 4) Modelos, menos o mantido.
  delete from ptw.separation x using limpeza_versoes v where v.unit_id = x.unit_id and v.id = x.version_id;
  delete from ptw.stage_status x using limpeza_versoes v where v.unit_id = x.unit_id and v.id = x.version_id;
  delete from ptw.sign_slot x using limpeza_versoes v where v.unit_id = x.unit_id and v.id = x.version_id;
  delete from ptw.stage x using limpeza_versoes v where v.unit_id = x.unit_id and v.id = x.version_id;
  delete from ptw.version_location_type x using limpeza_versoes v where v.unit_id = x.unit_id and v.id = x.version_id;
  delete from ptw.version_asset_type x using limpeza_versoes v where v.unit_id = x.unit_id and v.id = x.version_id;
  delete from ptw.version_work_type x using limpeza_versoes v where v.unit_id = x.unit_id and v.id = x.version_id;
  delete from ptw.template_version x using limpeza_versoes v where v.unit_id = x.unit_id and v.id = x.id;
  delete from ptw.template t where not (t.unit_id = manter_unit and t.id = manter_id);

  -- Travas de volta antes de conferir e de escrever na auditoria.
  for gat in select * from limpeza_gatilhos loop
    execute format('alter table %s enable trigger %I', gat.tabela, gat.nome);
  end loop;

  -- 5) Conferência: nenhuma chave estrangeira do esquema ficou apontando para o vazio (senão, tudo é desfeito).
  for c in select k.conrelid::regclass as filho, k.confrelid::regclass as pai, k.conkey, k.confkey
             from pg_constraint k where k.contype = 'f' and k.connamespace = 'ptw'::regnamespace loop
    select string_agg(format('p.%I = f.%I', b.attname, a.attname), ' and ' order by x.i),
           string_agg(format('f.%I is not null', a.attname), ' and ' order by x.i)
      into liga, cheio
      from unnest(c.conkey, c.confkey) with ordinality as x(ck, pk, i)
      join pg_attribute a on a.attrelid = c.filho and a.attnum = x.ck
      join pg_attribute b on b.attrelid = c.pai and b.attnum = x.pk;
    execute format('select count(*) from %s f where %s and not exists (select 1 from %s p where %s)', c.filho, cheio, c.pai, liga) into m;
    if m > 0 then bad := bad || format('%s → %s (%s) ', c.filho, c.pai, m); end if;
  end loop;
  if bad <> '' then raise exception 'Limpeza cancelada: referências sem destino em %', bad; end if;

  -- 6) Um evento do sistema por unidade, com as contagens e as chaves dos arquivos que ficaram no armazenamento.
  for u in select id from ptw.unit loop
    perform ptw.audit_system('sistema.limpeza.dados',
      'Limpeza de dados de teste: PTs, ativos e modelos (exceto Inspeção detalhada painel MT PA4)',
      (contagem -> u.id::text) || jsonb_build_object('arquivos', arquivos -> u.id::text), u.id);
  end loop;
  raise notice 'Limpeza concluída: %', contagem;
end
$limpeza$;


-- =====================================================================================================
-- ETAPA 3: resultado (só leitura). O que saiu e as chaves dos arquivos que podem ser apagados do armazenamento.
-- =====================================================================================================
select e.at, e.data - 'arquivos' as removidos, jsonb_array_length(e.data -> 'arquivos') as arquivos_no_armazenamento, e.data -> 'arquivos' as chaves
  from ptw.audit_event e
 where e.action = 'sistema.limpeza.dados'
 order by e.seq desc
 limit 5;

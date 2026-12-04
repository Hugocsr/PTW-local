-- Apagar UMA PT do ambiente de TESTE/PREVIEW, com tudo o que pende dela (04/12/2026).
-- Uso: troque o número nas DUAS etapas (procure por PT-UN01-2026-00011) e rode no SQL Editor do Supabase,
-- como dono (postgres), em três etapas: selecione o trecho e rode.
--
-- NÃO RODE EM PRODUÇÃO. Assinaturas, revisões, anexos, prorrogações e revalidações são registros só de inclusão:
-- a ETAPA 2 desliga essas travas só durante o próprio comando e as religa no fim (um erro desfaz tudo e as religa).
-- A trilha de auditoria não é tocada: os gatilhos dela seguem ligados e ela ganha o evento "sistema.limpeza.pt".
-- O número não volta a ser usado: a próxima PT criada recebe o número seguinte do contador.
-- Arquivos de anexo que só essa PT usava saem do banco; os objetos no armazenamento ficam (listados na ETAPA 3).


-- =====================================================================================================
-- ETAPA 1: conferir (só leitura).
-- =====================================================================================================
select p.number, p.state, p.scope, p.created_at,
       (select count(*) from ptw.signature s where s.unit_id = p.unit_id and s.permit_id = p.id) as assinaturas,
       (select count(*) from ptw.attachment a where a.unit_id = p.unit_id and a.permit_id = p.id) as anexos,
       (select count(*) from ptw.permit_answer a where a.unit_id = p.unit_id and a.permit_id = p.id) as respostas,
       (select count(*) from ptw.permit_revision r where r.unit_id = p.unit_id and r.permit_id = p.id) as revisoes,
       (select count(*) from ptw.permit_extension x where x.unit_id = p.unit_id and x.permit_id = p.id) as prorrogacoes,
       (select count(*) from ptw.visual_analysis v where v.unit_id = p.unit_id and v.permit_id = p.id) as analises_visuais
  from ptw.permit p
 where p.number = 'PT-UN01-2026-00011';


-- =====================================================================================================
-- ETAPA 2: apagar. Rode SÓ este bloco (de "do $apaga$" até "$apaga$;"): ou tudo acontece, ou nada.
-- =====================================================================================================
do $apaga$
declare
  numero constant text := 'PT-UN01-2026-00011';
  pu uuid; pid uuid; snap bytea; n integer;
  contagem jsonb; arquivos jsonb; gat record; c record; liga text; cheio text; m bigint; bad text := '';
begin
  perform set_config('lock_timeout', '10s', true);

  select count(*) into n from ptw.permit where number = numero;
  if n <> 1 then raise exception 'Nada apagado: esperava 1 PT com o número %, encontrei %', numero, n; end if;
  select unit_id, id, snapshot_sha256 into pu, pid, snap from ptw.permit where number = numero;

  -- Arquivos usados só por esta PT (o mesmo arquivo pode estar em outra PT: esse fica).
  create temp table apaga_blobs on commit drop as
    select distinct b.unit_id, b.sha256 from (
        select unit_id, sha256 from ptw.attachment where unit_id = pu and permit_id = pid
        union all select unit_id, preview_sha256 from ptw.attachment where unit_id = pu and permit_id = pid and preview_sha256 is not null
        union all select unit_id, sent_sha256 from ptw.visual_analysis where unit_id = pu and permit_id = pid) b
     where not exists (select 1 from ptw.attachment a where a.unit_id = b.unit_id and a.permit_id <> pid and (a.sha256 = b.sha256 or a.preview_sha256 = b.sha256))
       and not exists (select 1 from ptw.visual_analysis v where v.unit_id = b.unit_id and v.permit_id <> pid and v.sent_sha256 = b.sha256);
  select coalesce(jsonb_agg(b.object_key order by b.object_key), '[]') into arquivos
    from ptw.blob b join apaga_blobs x on x.unit_id = b.unit_id and x.sha256 = b.sha256;
  contagem := jsonb_build_object('pt', numero, 'id', pid,
    'assinaturas', (select count(*) from ptw.signature where unit_id = pu and permit_id = pid),
    'anexos', (select count(*) from ptw.attachment where unit_id = pu and permit_id = pid),
    'respostas', (select count(*) from ptw.permit_answer where unit_id = pu and permit_id = pid),
    'revisoes', (select count(*) from ptw.permit_revision where unit_id = pu and permit_id = pid));

  -- Travas de "só inclusão" desligadas só neste comando; os gatilhos da auditoria continuam ligados.
  create temp table apaga_gatilhos on commit drop as
    select t.tgrelid::regclass as tabela, t.tgname as nome
      from pg_trigger t
     where not t.tgisinternal and t.tgenabled <> 'D' and (t.tgtype & 8) <> 0
       and not ptw.audit_protected_trigger(t.tgname)
       and t.tgrelid in ('ptw.permit'::regclass, 'ptw.permit_answer'::regclass, 'ptw.permit_team'::regclass, 'ptw.permit_asset'::regclass,
                         'ptw.permit_extension'::regclass, 'ptw.permit_revalidation'::regclass, 'ptw.permit_revision'::regclass,
                         'ptw.signature'::regclass, 'ptw.attachment'::regclass, 'ptw.blob'::regclass, 'ptw.form_snapshot'::regclass,
                         'ptw.visual_analysis'::regclass, 'ptw.visual_review'::regclass);
  for gat in select * from apaga_gatilhos loop
    execute format('alter table %s disable trigger %I', gat.tabela, gat.nome);
  end loop;

  delete from ptw.visual_review where unit_id = pu and permit_id = pid;
  delete from ptw.visual_analysis where unit_id = pu and permit_id = pid;
  delete from ptw.permit_revalidation where unit_id = pu and permit_id = pid;
  delete from ptw.permit_extension where unit_id = pu and permit_id = pid;
  delete from ptw.signature where unit_id = pu and permit_id = pid;
  delete from ptw.attachment where unit_id = pu and permit_id = pid;
  delete from ptw.permit_answer where unit_id = pu and permit_id = pid;
  delete from ptw.permit_team where unit_id = pu and permit_id = pid;
  delete from ptw.permit_asset where unit_id = pu and permit_id = pid;
  delete from ptw.permit_revision where unit_id = pu and permit_id = pid;
  delete from ptw.permit where unit_id = pu and id = pid;
  -- O formulário congelado só sai se nenhuma outra PT o usa.
  if snap is not null and not exists (select 1 from ptw.permit where unit_id = pu and snapshot_sha256 = snap) then
    delete from ptw.form_snapshot where unit_id = pu and sha256 = snap;
  end if;
  delete from ptw.blob b using apaga_blobs x where x.unit_id = b.unit_id and x.sha256 = b.sha256;

  for gat in select * from apaga_gatilhos loop
    execute format('alter table %s enable trigger %I', gat.tabela, gat.nome);
  end loop;

  -- Conferência: nenhuma chave estrangeira das tabelas da PT ficou apontando para o vazio (senão, tudo é desfeito).
  for c in select k.conrelid::regclass as filho, k.confrelid::regclass as pai, k.conkey, k.confkey
             from pg_constraint k where k.contype = 'f' and k.connamespace = 'ptw'::regnamespace
              and k.confrelid in ('ptw.permit'::regclass, 'ptw.attachment'::regclass, 'ptw.blob'::regclass, 'ptw.form_snapshot'::regclass,
                                  'ptw.visual_analysis'::regclass, 'ptw.signature'::regclass, 'ptw.permit_revision'::regclass) loop
    select string_agg(format('p.%I = f.%I', b.attname, a.attname), ' and ' order by x.i),
           string_agg(format('f.%I is not null', a.attname), ' and ' order by x.i)
      into liga, cheio
      from unnest(c.conkey, c.confkey) with ordinality as x(ck, pk, i)
      join pg_attribute a on a.attrelid = c.filho and a.attnum = x.ck
      join pg_attribute b on b.attrelid = c.pai and b.attnum = x.pk;
    execute format('select count(*) from %s f where %s and not exists (select 1 from %s p where %s)', c.filho, cheio, c.pai, liga) into m;
    if m > 0 then bad := bad || format('%s → %s (%s) ', c.filho, c.pai, m); end if;
  end loop;
  if bad <> '' then raise exception 'Nada apagado: referências sem destino em %', bad; end if;

  perform ptw.audit_system('sistema.limpeza.pt', 'Limpeza de teste: PT ' || numero || ' apagada para refazer a demonstração',
    contagem || jsonb_build_object('arquivos', arquivos), pu);
  raise notice 'PT apagada: %', contagem;
end
$apaga$;


-- =====================================================================================================
-- ETAPA 3: resultado (só leitura).
-- =====================================================================================================
select e.at, e.data - 'arquivos' as removido, e.data -> 'arquivos' as arquivos_no_armazenamento
  from ptw.audit_event e where e.action = 'sistema.limpeza.pt' order by e.seq desc limit 3;
select count(*) as ainda_existe from ptw.permit where number = 'PT-UN01-2026-00011';

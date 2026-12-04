-- Publicação 04/12/2026: rubrica obrigatória na assinatura (SPEC 038).
-- Atualização para um banco que já roda a publicação de 03/12/2026 (2026-12-03-desempenho.sql).
-- Rodar como dono (postgres do Supabase) ANTES do push, no SQL Editor, em DUAS etapas (selecione e rode):
--   ETAPA 1: o esquema (tabela, colunas, funções, permissões), numa transação.
--   ETAPA 2 (só leitura): conferência.
-- Não apaga nem altera assinaturas existentes: elas continuam válidas, sem rubrica. A partir daqui, toda
-- assinatura nova precisa de rubrica (PTW38). Pode ser rodado de novo.

-- =====================================================================================================
-- ETAPA 1
-- =====================================================================================================
begin;
set local search_path = ptw, public;
set local lock_timeout = '10s';

-- 1) Imagem válida de rubrica.
create or replace function ptw.mark_check(p_unit uuid, p_sha bytea) returns void
  language plpgsql stable as $$
declare b record;
begin
  select mime, size into b from ptw.blob where unit_id = p_unit and sha256 = p_sha;
  if not found or b.mime <> 'image/png' or b.size > 204800 then
    raise exception 'A rubrica deve ser uma imagem PNG de até 200 KB enviada antes de assinar' using errcode = '23514';
  end if;
end $$;

-- 2) Rubrica cadastrada da pessoa.
create table if not exists ptw.person_signature (
  unit_id        uuid not null,
  id             uuid not null default uuidv7(),
  person_id      uuid not null,
  sha256         bytea not null check (length(sha256) = 32),
  created_at     timestamptz not null default now(),
  revoked_at     timestamptz,
  revoked_reason text check (length(btrim(revoked_reason)) between 1 and 500),
  revoked_by     uuid,
  primary key (unit_id, id),
  foreign key (unit_id, person_id) references ptw.person (unit_id, id),
  foreign key (unit_id, sha256) references ptw.blob (unit_id, sha256),
  foreign key (unit_id, revoked_by) references ptw.person (unit_id, id),
  check ((revoked_at is null) = (revoked_reason is null))
);
create unique index if not exists person_signature_live_uq on ptw.person_signature (unit_id, person_id) where revoked_at is null;

create or replace function ptw.person_signature_guard() returns trigger language plpgsql as $$
declare su boolean := coalesce((select r.rolsuper from pg_catalog.pg_roles r where r.rolname = current_user), false);
begin
  if tg_op = 'DELETE' then
    raise exception 'Rubrica cadastrada não se apaga: desative' using errcode = 'PTW01';
  end if;
  if tg_op = 'INSERT' then
    if new.person_id is distinct from ptw.current_person() and not su then
      raise exception 'A rubrica é cadastrada só pela própria pessoa' using errcode = '42501';
    end if;
    new.created_at := now(); new.revoked_at := null; new.revoked_reason := null; new.revoked_by := null;
    perform ptw.mark_check(new.unit_id, new.sha256);
    return new;
  end if;
  if old.revoked_at is not null or new.revoked_at is null
     or (new.person_id, new.sha256, new.created_at) is distinct from (old.person_id, old.sha256, old.created_at) then
    raise exception 'Rubrica cadastrada só pode ser desativada' using errcode = 'PTW01';
  end if;
  if old.person_id is distinct from ptw.current_person() and not 'cadastro' = any (ptw.actor_grants()) and not su then
    raise exception 'Só a própria pessoa ou quem cuida do cadastro desativa a rubrica' using errcode = '42501';
  end if;
  new.revoked_at := now(); new.revoked_by := ptw.current_person();
  return new;
end $$;

create or replace function ptw.my_signature_set(p_sha bytea) returns uuid
  language plpgsql as $$
declare me uuid := ptw.current_person(); nid uuid;
begin
  if me is null then raise exception 'Sem pessoa na sessão' using errcode = '42501'; end if;
  update ptw.person_signature set revoked_at = now(), revoked_reason = 'Trocada pela própria pessoa'
   where unit_id = ptw.current_unit() and person_id = me and revoked_at is null;
  insert into ptw.person_signature (unit_id, person_id, sha256) values (ptw.current_unit(), me, p_sha) returning id into nid;
  return nid;
end $$;

create or replace function ptw.person_signature_revoke(p_person uuid, p_reason text) returns boolean
  language plpgsql as $$
begin
  update ptw.person_signature set revoked_at = now(), revoked_reason = p_reason
   where unit_id = ptw.current_unit() and person_id = p_person and revoked_at is null;
  return found;
end $$;
drop trigger if exists person_signature_guard on ptw.person_signature;
create trigger person_signature_guard before insert or update or delete on ptw.person_signature
  for each row execute function ptw.person_signature_guard();
do $$ begin
  if not exists (select 1 from pg_trigger where tgrelid = 'ptw.person_signature'::regclass and tgname = 'audit_row') then
    create trigger audit_row after insert or update or delete on ptw.person_signature for each row
      execute function ptw.audit_row('cadastro.pessoa.rubrica.cadastrada', 'cadastro.pessoa.rubrica.desativada', 'cadastro.pessoa.rubrica.removida', 'Rubrica', 'person_id');
  end if;
end $$;
alter table ptw.person_signature enable row level security;
drop policy if exists unit_isolation on ptw.person_signature;
create policy unit_isolation on ptw.person_signature using (unit_id = (select ptw.current_unit()))
  with check (unit_id = (select ptw.current_unit()));
grant select on ptw.person_signature to ptw_app;
grant insert, update (revoked_at, revoked_reason, revoked_by) on ptw.person_signature to ptw_app;

-- 3) A rubrica de cada assinatura (nula nas antigas).
alter table ptw.signature add column if not exists mark_kind text;
alter table ptw.signature add column if not exists mark_sha256 bytea;
do $$ begin
  if not exists (select 1 from pg_constraint where conrelid = 'ptw.signature'::regclass and conname = 'signature_mark_kind_check') then
    alter table ptw.signature add constraint signature_mark_kind_check check (mark_kind in ('cadastrada', 'desenho', 'nome'));
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'ptw.signature'::regclass and conname = 'signature_mark_check') then
    alter table ptw.signature add constraint signature_mark_check check ((mark_kind is null) = (mark_sha256 is null));
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'ptw.signature'::regclass and conname = 'signature_mark_blob_fk') then
    alter table ptw.signature add constraint signature_mark_blob_fk foreign key (unit_id, mark_sha256) references ptw.blob (unit_id, sha256);
  end if;
end $$;
grant insert, update (voided_at, voided_reason) on ptw.signature to ptw_app;

-- 4) Regras da assinatura com a rubrica.
create or replace function ptw.signature_before_insert() returns trigger language plpgsql as $$
declare p record; sl record; who record; why text; cur uuid; k ptw.stage_kind; stg text;
  su boolean := coalesce((select r.rolsuper from pg_catalog.pg_roles r where r.rolname = current_user), false);
begin
  if new.person_id is distinct from ptw.current_person() and not su then
    raise exception 'A assinatura fica em nome de quem está na sessão' using errcode = '42501';
  end if;
  new.signed_at := now(); new.voided_at := null; new.voided_reason := null;
  new.delegation_id := null; new.represented_person_id := null;
  -- Trava a PT: serializa assinaturas da mesma PT (separação sob corrida).
  select pm.state, pm.revision, pm.version_id, pm.author_id, pm.hold_reason, pm.resumed_at, pm.resumed_by, pm.work_window,
         l.path, (now() at time zone u.timezone)::date as today, u.timezone into p
    from ptw.permit pm
    join ptw.location l on l.unit_id = pm.unit_id and l.id = pm.location_id
    join ptw.unit u on u.id = pm.unit_id
   where pm.unit_id = new.unit_id and pm.id = new.permit_id
   for no key update of pm;
  if p.state in ('encerrada', 'cancelada') then
    raise exception 'A PT está % e não aceita assinatura', ptw.state_label(p.state) using errcode = 'PTW07';
  end if;
  if new.rev <> p.revision then
    raise exception 'Assinatura na revisão %, a PT está na %', new.rev, p.revision using errcode = 'PTW07';
  end if;
  select * into sl from ptw.sign_slot where unit_id = new.unit_id and id = new.slot_id;
  if sl.version_id <> p.version_id then
    raise exception 'A assinatura não é desta versão do modelo' using errcode = 'PTW07';
  end if;
  select st.kind, st.name into k, stg from ptw.stage st where st.unit_id = new.unit_id and st.id = sl.stage_id;

  if p.state in ('rascunho', 'devolvida') then
    raise exception 'A PT está % e não aceita assinatura: envie primeiro', ptw.state_label(p.state) using errcode = 'PTW19';
  end if;
  if p.state = 'expirada' or (p.state = 'suspensa' and p.resumed_at is null) then
    if k is distinct from 'entrega' then
      if p.state = 'suspensa' and p.hold_reason is not null then
        raise exception 'A PT está Suspensa: aguarda Retomada' using errcode = 'PTW19';
      end if;
      raise exception 'A PT está %: só a Entrega da área', ptw.state_label(p.state) using errcode = 'PTW19';
    end if;
  end if;

  cur := ptw.permit_current_stage(new.unit_id, new.permit_id);
  if cur is null then
    raise exception 'Nenhuma assinatura pendente' using errcode = 'PTW20';
  end if;
  if cur <> sl.stage_id then
    raise exception 'Só a etapa atual (%) aceita assinatura', (select name from ptw.stage where unit_id = new.unit_id and id = cur)
      using errcode = 'PTW20';
  end if;
  -- "Obrigatória só quando": se a condição não vale com as respostas da PT, a assinatura não é pedida nesta PT.
  if exists (select 1 from ptw.sign_slot s
              where s.unit_id = new.unit_id and s.id = new.slot_id and s.required_when_item is not null
                and not ptw.slot_required(s, (select coalesce(jsonb_object_agg(a.item_id, a.value), '{}')
                                                from ptw.permit_answer a where a.unit_id = new.unit_id and a.permit_id = new.permit_id))) then
    raise exception 'Esta assinatura não é pedida nesta PT (%)', sl.meaning using errcode = 'PTW20';
  end if;
  if k = 'solicitacao' and new.person_id <> p.author_id then
    raise exception 'Só o solicitante assina a Solicitação' using errcode = 'PTW17';
  end if;
  if p.hold_reason is not null and k in ('aceite_campo', 'aceite_area') then
    raise exception 'Parada registrada: % aguarda Retomada', stg using errcode = 'PTW21';
  end if;
  if k = 'aceite_campo' and new.person_id = p.resumed_by then
    raise exception 'Quem registrou a Retomada não faz o novo Aceite no campo' using errcode = 'PTW22';
  end if;
  if k = 'aceite_campo' and not (now() >= lower(p.work_window) and now() <= upper(p.work_window)) then
    raise exception 'Aceite no campo só dentro da janela (% a %)',
      to_char(lower(p.work_window) at time zone p.timezone, 'DD/MM HH24:MI'),
      to_char(upper(p.work_window) at time zone p.timezone, 'DD/MM HH24:MI') using errcode = 'PTW23';
  end if;
  if now() > upper(p.work_window) and p.state <> 'entregue' and k is distinct from 'entrega' then
    raise exception 'Janela encerrada' using errcode = 'PTW23';
  end if;

  select login into who from ptw.person where unit_id = new.unit_id and id = new.person_id;
  if who.login is null then
    raise exception 'Pessoa não elegível: sem login (contato não assina)' using errcode = 'PTW08';
  end if;
  if sl.kind = 'pessoa' and new.person_id <> sl.person_id then
    select d.id into new.delegation_id from ptw.delegation d
      where d.unit_id=new.unit_id and d.id=ptw.delegation_for(new.unit_id,new.slot_id,new.person_id,p.path) and d.revoked_at is null for update;
    if new.delegation_id is null or new.delegation_id is distinct from ptw.delegation_for(new.unit_id,new.slot_id,new.person_id,p.path) then
      raise exception 'Esta assinatura é da pessoa indicada; não há delegação administrativa válida' using errcode='PTW08';
    end if;
    new.represented_person_id := sl.person_id;
  end if;
  why := ptw.person_ineligible_any(new.unit_id, new.person_id, case when sl.kind = 'cargo' or sl.delegable then sl.role_ids end, p.today, p.path);
  if why is not null then
    raise exception 'Pessoa não elegível: %', why using errcode = 'PTW08';
  end if;

  perform 1
    from ptw.separation s
    join ptw.signature g on g.unit_id = s.unit_id and g.permit_id = new.permit_id and g.rev = new.rev
                        and (g.person_id in (new.person_id,new.represented_person_id) or g.represented_person_id in (new.person_id,new.represented_person_id)) and g.voided_at is null
                        and g.slot_id = case when s.slot_a = new.slot_id then s.slot_b else s.slot_a end
   where s.unit_id = new.unit_id and s.version_id = p.version_id
     and (s.slot_a = new.slot_id or s.slot_b = new.slot_id);
  if found then
    raise exception 'A mesma pessoa não pode assinar as duas partes separadas' using errcode = 'PTW09';
  end if;
  -- Uma pessoa assina uma vez por etapa e revisão (qualquer assinatura da etapa).
  perform 1 from ptw.signature g join ptw.sign_slot s2 on s2.unit_id = g.unit_id and s2.id = g.slot_id
   where g.unit_id = new.unit_id and g.permit_id = new.permit_id and g.rev = new.rev and g.voided_at is null
     and (g.person_id in (new.person_id,new.represented_person_id) or g.represented_person_id in (new.person_id,new.represented_person_id)) and s2.stage_id = sl.stage_id;
  if found then
    raise exception 'Você já assinou esta etapa (%)', stg using errcode = 'PTW30';
  end if;
  -- SPEC 038 (depois das regras de quem pode assinar): toda assinatura nova leva a rubrica. "cadastrada" copia a imagem ativa da pessoa agora
  -- (trocá-la depois não muda esta assinatura); desenho e nome escrito chegam como blob PNG.
  if new.mark_kind = 'cadastrada' then
    select ps.sha256 into new.mark_sha256 from ptw.person_signature ps
     where ps.unit_id = new.unit_id and ps.person_id = new.person_id and ps.revoked_at is null;
    if new.mark_sha256 is null then
      if not su then raise exception 'Você ainda não cadastrou sua rubrica: desenhe para assinar' using errcode = 'PTW38'; end if;
      new.mark_kind := null;
    end if;
  elsif new.mark_kind is not null then
    perform ptw.mark_check(new.unit_id, new.mark_sha256);
  end if;
  if new.mark_kind is null and not su then
    raise exception 'Falta a sua rubrica para assinar' using errcode = 'PTW38';
  end if;
  return new;
end $$;

create or replace function ptw.signature_guard() returns trigger language plpgsql as $$
begin
  if tg_op = 'DELETE' or old.voided_at is not null or new.voided_at is null
     or (new.permit_id, new.rev, new.slot_id, new.person_id, new.signed_at, new.delegation_id, new.represented_person_id, new.mark_kind, new.mark_sha256)
        is distinct from (old.permit_id, old.rev, old.slot_id, old.person_id, old.signed_at, old.delegation_id, old.represented_person_id, old.mark_kind, old.mark_sha256) then
    raise exception 'Assinatura só pode ser anulada' using errcode = 'PTW01';
  end if;
  return new;
end $$;

create or replace function ptw.signature_audit() returns trigger
  language plpgsql security definer set search_path = ptw, pg_catalog as $$
declare meaning text;
begin
  select s.meaning into meaning from ptw.sign_slot s where s.unit_id = new.unit_id and s.id = new.slot_id;
  if tg_op = 'INSERT' then
    perform ptw.audit_emit(new.unit_id, 'pt.assinatura', true, 'Assinou: ' || meaning,
      jsonb_build_object('slot', new.slot_id, 'pessoa', new.person_id) || case when new.delegation_id is null then '{}'::jsonb else jsonb_build_object('delegacao',new.delegation_id,'representado',new.represented_person_id) end
        || case when new.mark_kind is null then '{}'::jsonb else jsonb_build_object('rubrica', new.mark_kind, 'rubrica_sha256', encode(new.mark_sha256, 'hex')) end, new.permit_id, new.rev, null,
      'signature', new.id, new.person_id);
  elsif new.voided_at is not null and old.voided_at is null then
    perform ptw.audit_emit(new.unit_id, 'pt.assinatura.anulada', true,
      'Assinatura anulada (' || meaning || '): ' || new.voided_reason,
      jsonb_build_object('slot', new.slot_id, 'pessoa', new.person_id, 'motivo', new.voided_reason),
      new.permit_id, new.rev, null, 'signature', new.id);
  end if;
  return null;
end $$;

-- 5) Enviar e Assinar recebem a rubrica (a assinatura antiga das funções sai).
drop function if exists ptw.permit_submit(uuid, uuid, boolean);
drop function if exists ptw.permit_sign(uuid, uuid, uuid, integer, uuid);
create or replace function ptw.permit_submit(p_unit uuid, p_permit uuid, p_sign boolean default true,
                                  p_mark_kind text default null, p_mark_sha bytea default null) returns text
  language plpgsql as $$
declare pm ptw.permit; h bytea; nrev integer; st uuid; sl uuid;
begin
  select * into pm from ptw.permit where unit_id = p_unit and id = p_permit for update;
  if not found then raise exception 'PT inexistente na unidade' using errcode = '23503'; end if;
  if pm.state not in ('rascunho', 'devolvida') then
    raise exception 'Só um rascunho ou uma PT devolvida pode ser enviada' using errcode = 'PTW05';
  end if;
  if not exists (select 1 from ptw.permit_asset where unit_id = p_unit and permit_id = p_permit) then
    raise exception 'A PT precisa de ao menos um ativo' using errcode = 'PTW04';
  end if;
  h := coalesce(pm.snapshot_sha256, ptw.freeze_form(p_unit, ptw.frozen_form(p_unit, pm.version_id)));
  nrev := pm.revision + case when pm.state = 'devolvida' then 1 else 0 end;
  update ptw.permit
     set state = 'em_analise',
         number = coalesce(number, ptw.next_permit_number(p_unit)),
         snapshot_sha256 = h, snapshot_at = coalesce(snapshot_at, now()), state_note = null, revision = nrev
   where unit_id = p_unit and id = p_permit
  returning number into pm.number;
  if pm.state = 'devolvida' then
    update ptw.signature g set voided_at = now(), voided_reason = 'Reenviada após devolução: vale a revisão ' || nrev
     where g.unit_id = p_unit and g.permit_id = p_permit and g.rev < nrev and g.voided_at is null;
    insert into ptw.permit_revision (unit_id, permit_id, rev, reason, sha256)
    values (p_unit, p_permit, nrev, 'Reenviada após devolução', ptw.permit_content_sha256(p_unit, p_permit));
  end if;
  if p_sign then
    select g.id into st from ptw.stage g where g.unit_id = p_unit and g.version_id = pm.version_id and g.kind = 'solicitacao';
    select s.id into sl from ptw.sign_slot s where s.unit_id = p_unit and s.stage_id = st order by s.position, s.id limit 1;
    if sl is not null and ptw.permit_current_stage(p_unit, p_permit) = st then
      insert into ptw.signature (unit_id, permit_id, rev, slot_id, person_id, mark_kind, mark_sha256)
      values (p_unit, p_permit, nrev, sl, ptw.current_person(), coalesce(p_mark_kind, 'cadastrada'),
              case when p_mark_kind is null or p_mark_kind = 'cadastrada' then null else p_mark_sha end);
    end if;
  end if;
  return pm.number;
end $$;

create or replace function ptw.permit_sign(p_unit uuid, p_permit uuid, p_slot uuid, p_rev integer, p_id uuid default null,
                                p_mark_kind text default null, p_mark_sha bytea default null)
  returns ptw.permit_state language plpgsql as $$
declare me uuid := ptw.current_person(); pm record; g record; k ptw.stage_kind; nxt ptw.permit_state;
begin
  if me is null then
    raise exception 'Pessoa não elegível: sem pessoa na sessão' using errcode = 'PTW08';
  end if;
  select state into pm from ptw.permit where unit_id = p_unit and id = p_permit for no key update;
  if not found then raise exception 'PT inexistente na unidade' using errcode = '23503'; end if;
  if p_id is not null then
    select permit_id, slot_id, rev, person_id into g from ptw.signature where unit_id = p_unit and id = p_id;
    if found then
      if (g.permit_id, g.slot_id, g.rev, g.person_id) is distinct from (p_permit, p_slot, p_rev, me) then
        raise exception 'Já existe outra assinatura com este id' using errcode = '23505';
      end if;
      return pm.state;
    end if;
  end if;
  insert into ptw.signature (unit_id, id, permit_id, rev, slot_id, person_id, mark_kind, mark_sha256)
  values (p_unit, coalesce(p_id, uuidv7()), p_permit, p_rev, p_slot, me, coalesce(p_mark_kind, 'cadastrada'),
          case when p_mark_kind is null or p_mark_kind = 'cadastrada' then null else p_mark_sha end);
  select st.kind into k from ptw.sign_slot sl join ptw.stage st on st.unit_id = sl.unit_id and st.id = sl.stage_id
   where sl.unit_id = p_unit and sl.id = p_slot;
  select state, version_id, work_window into pm from ptw.permit where unit_id = p_unit and id = p_permit;
  if k = 'emissao' then
    perform ptw.window_check(p_unit, pm.version_id, pm.work_window);
  end if;
  nxt := ptw.permit_state_after_sign(p_unit, p_permit);
  if nxt <> pm.state then
    if pm.state = 'suspensa' and nxt = 'ativa' then
      update ptw.permit set state = nxt, resumed_reason = null, resumed_by = null, resumed_at = null
       where unit_id = p_unit and id = p_permit;
    else
      update ptw.permit set state = nxt where unit_id = p_unit and id = p_permit;
    end if;
  end if;
  return nxt;
end $$;

grant execute on function ptw.mark_check(uuid, bytea), ptw.person_signature_guard(), ptw.my_signature_set(bytea),
  ptw.person_signature_revoke(uuid, text), ptw.permit_submit(uuid, uuid, boolean, text, bytea),
  ptw.permit_sign(uuid, uuid, uuid, integer, uuid, text, bytea) to ptw_app;

commit;


-- =====================================================================================================
-- ETAPA 2 (só leitura): conferência. Deve listar a tabela, as duas colunas e as duas funções com 7 e 5 argumentos.
-- =====================================================================================================
select 'tabela person_signature' as item, to_regclass('ptw.person_signature') is not null as ok
union all select 'coluna signature.mark_kind', exists (select 1 from information_schema.columns where table_schema = 'ptw' and table_name = 'signature' and column_name = 'mark_kind')
union all select 'coluna signature.mark_sha256', exists (select 1 from information_schema.columns where table_schema = 'ptw' and table_name = 'signature' and column_name = 'mark_sha256')
union all select 'permit_sign com rubrica', exists (select 1 from pg_proc where proname = 'permit_sign' and pronargs = 7)
union all select 'permit_submit com rubrica', exists (select 1 from pg_proc where proname = 'permit_submit' and pronargs = 5)
union all select 'sem permit_sign antiga', not exists (select 1 from pg_proc where proname = 'permit_sign' and pronargs = 5);

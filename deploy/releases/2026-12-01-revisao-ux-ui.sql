-- Publicação 01/12/2026: revisão de UI/UX (SPEC 022) e troca do delegante numa delegação agendada (SPEC 003,
-- decisão 3 revista em 25/11). A revisão de UI/UX não muda o banco; este script só alinha a guarda da delegação
-- e a permissão da API ao que o esquema já diz (db/schema/26_governance.sql e 60_acesso.sql).
-- Rodar como dono (postgres do Supabase), numa transação só, ANTES do push. Não altera dados. Pode rodar de novo.
begin;
set local search_path = ptw, public;
set local lock_timeout = '10s';

-- 1) Guarda da delegação: a agendada pode trocar também o delegante, com todas as regras da criação.
create or replace function ptw.delegation_guard() returns trigger language plpgsql as $$
declare sl record; loc ltree; today date;
begin
  if ptw.current_person() is null then raise insufficient_privilege using message='Delegação exige pessoa autenticada'; end if;
  if tg_op='UPDATE' then
    if old.revoked_at is not null then
      raise check_violation using message='Delegação revogada não pode ser alterada';
    end if;
    if new.revoked_at is not null then
      -- Revogação: só os campos da revogação mudam.
      if (to_jsonb(new)-array['revoked_at','revoked_by','revoked_reason','revision'])
         is distinct from (to_jsonb(old)-array['revoked_at','revoked_by','revoked_reason','revision']) then
        raise check_violation using message='Delegação só pode ser revogada; preserve a autorização original';
      end if;
      new.revoked_at:=clock_timestamp();new.revoked_by:=ptw.current_person();new.revision:=old.revision+1;
      return new;
    end if;
    -- Edição (SPEC 003): só enquanto agendada (inclusive o delegante); tudo é conferido de novo abaixo.
    if old.starts_at<=clock_timestamp() then
      raise check_violation using message='A delegação já entrou em vigor: não pode mais ser editada. Revogue e crie outra, se precisar.';
    end if;
    if new.id<>old.id or new.unit_id<>old.unit_id then
      raise check_violation using message='A identificação da delegação não muda';
    end if;
    -- Trocar o delegante muda de quem é o poder: a trava passa a ser também a do delegante antigo.
    if new.delegator_id<>old.delegator_id then
      perform pg_advisory_xact_lock(hashtextextended('delegation:'||old.unit_id::text||':'||old.delegator_id::text,0));
    end if;
  end if;
  if new.ends_at<=clock_timestamp() or new.starts_at<clock_timestamp()-interval '5 minutes' then
    raise check_violation using message='O período de delegação deve começar agora ou no futuro';
  end if;
  select l.path into loc from ptw.location l where l.unit_id=new.unit_id and l.id=new.scope_location_id;
  select (clock_timestamp() at time zone u.timezone)::date into today from ptw.unit u where u.id=new.unit_id;
  if new.slot_id is null then
    -- Mandato geral: o delegante precisa ser o aprovador nominal de ao menos uma aprovação administrativa
    -- delegável, e as duas pessoas precisam do cargo dessa aprovação no escopo. Cada uso volta a conferir.
    if not exists(select 1 from ptw.sign_slot s join ptw.stage st on st.unit_id=s.unit_id and st.id=s.stage_id
        join ptw.template_version v on v.unit_id=s.unit_id and v.id=s.version_id
        where s.unit_id=new.unit_id and s.person_id=new.delegator_id and s.delegable and st.kind is null and v.status<>'rascunho') then
      raise check_violation using message='O delegante não é aprovador nominal de nenhuma aprovação administrativa delegável';
    end if;
    if not exists(select 1 from ptw.sign_slot s join ptw.stage st on st.unit_id=s.unit_id and st.id=s.stage_id
        join ptw.template_version v on v.unit_id=s.unit_id and v.id=s.version_id
        where s.unit_id=new.unit_id and s.person_id=new.delegator_id and s.delegable and st.kind is null and v.status<>'rascunho'
          and ptw.person_ok(new.unit_id,new.delegator_id,s.role_ids,today,loc,true)
          and ptw.person_ok(new.unit_id,new.delegate_id,s.role_ids,today,loc,true)) then
      raise check_violation using message='Delegante e delegado precisam de conta e cargo válidos no escopo';
    end if;
  else
    select s.*, st.kind as stage_kind into sl from ptw.sign_slot s join ptw.stage st on st.unit_id=s.unit_id and st.id=s.stage_id
      join ptw.template_version v on v.unit_id=s.unit_id and v.id=s.version_id
      where s.unit_id=new.unit_id and s.id=new.slot_id and v.status<>'rascunho';
    if not found or not sl.delegable or sl.stage_kind is not null or sl.person_id<>new.delegator_id then
      raise check_violation using message='A assinatura não permite esta delegação administrativa';
    end if;
    if not ptw.person_ok(new.unit_id,new.delegator_id,sl.role_ids,today,loc,true)
       or not ptw.person_ok(new.unit_id,new.delegate_id,sl.role_ids,today,loc,true) then
      raise check_violation using message='Delegante e delegado precisam de conta e cargo válidos no escopo';
    end if;
  end if;
  -- Um mandato por vez para o mesmo delegante e a mesma aprovação (o geral cobre todas).
  perform pg_advisory_xact_lock(hashtextextended('delegation:'||new.unit_id::text||':'||new.delegator_id::text,0));
  if exists(select 1 from ptw.delegation d where d.unit_id=new.unit_id and d.delegator_id=new.delegator_id and d.revoked_at is null
      and d.id<>new.id and (d.slot_id is null or new.slot_id is null or d.slot_id=new.slot_id)
      and tstzrange(d.starts_at,d.ends_at,'[)') && tstzrange(new.starts_at,new.ends_at,'[)')) then
    raise unique_violation using message='Já existe delegação sobreposta para este delegante e esta aprovação';
  end if;
  if tg_op='UPDATE' then
    new.created_by:=old.created_by;new.created_at:=old.created_at;new.revision:=old.revision+1;
  else
    new.created_by:=ptw.current_person();new.created_at:=clock_timestamp();new.revision:=1;
  end if;
  new.revoked_at:=null;new.revoked_by:=null;new.revoked_reason:=null;
  return new;
end $$;

-- 2) A API pode gravar o delegante na edição (a autoria e o id continuam fechados).
grant update (revoked_at, revoked_by, revoked_reason, slot_id, delegator_id, delegate_id, scope_location_id, starts_at, ends_at, reason) on ptw.delegation to ptw_app;

commit;

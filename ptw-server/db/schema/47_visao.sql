-- SPEC 020: verificação visual por foto (apoio à conferência; provedor trocável FORA do banco).
--
-- O banco não conhece o provedor: guarda o resultado CANÔNICO (`result`, com schemaVersion), o bruto
-- do provedor só para auditoria (`raw`) e as conferências humanas (somente inclusão).
--   result = {"schemaVersion":1,"requestNewPhoto":bool,
--             "evaluations":[{"key","state","label","classKey"?,"classLabel"?}],
--             "provider":{"key","label","model"?,"version"?,"analysisId"?}}
--   state  = conferir | sem_alerta | nao_se_aplica | nao_verificavel | informativo
-- Item do formulário `verificacao_visual` (ver 40_formulario.sql): analysis, hint?, min, max, policy {<chave>: info|confirm|block}, allowSkip.
-- Chave de avaliação sem política no item vale `confirm` quando o estado é `conferir`.
set search_path = ptw, public;

create type ptw.visual_status as enum ('pendente', 'concluida', 'falhou');
create type ptw.visual_decision as enum ('confirmado', 'descartado');

-- Integrações da unidade (hoje só `visao`). A credencial NUNCA mora aqui: é segredo do servidor.
create table ptw.unit_integration (
  unit_id      uuid not null references ptw.unit (id),
  key          text not null check (key ~ '^[a-z][a-z0-9_]{1,30}$'),
  enabled      boolean not null default false,
  changed_by   uuid,
  changed_at   timestamptz not null default now(),
  last_test_at timestamptz,
  last_test_ok boolean,
  primary key (unit_id, key),
  foreign key (unit_id, changed_by) references ptw.person (unit_id, id),
  check ((last_test_at is null) = (last_test_ok is null))
);
create function ptw.unit_integration_before() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' or new.enabled is distinct from old.enabled then
    new.changed_by := ptw.current_person();
    new.changed_at := now();
  end if;
  return new;
end $$;
create trigger unit_integration_before before insert or update on ptw.unit_integration
  for each row execute function ptw.unit_integration_before();

create function ptw.integration_enabled(p_unit uuid, p_key text) returns boolean language sql stable as $$
  select coalesce((select enabled from ptw.unit_integration where unit_id = p_unit and key = p_key), false)
$$;

create table ptw.visual_analysis (
  unit_id              uuid not null,
  id                   uuid not null default uuidv7(),
  permit_id            uuid not null,
  item_id              text not null check (length(item_id) between 1 and 64),
  attachment_id        uuid not null,
  sent_sha256          bytea not null,
  analysis_key         text not null check (analysis_key ~ '^[a-z][a-z0-9_]{1,40}$'),
  status               ptw.visual_status not null default 'pendente',
  provider_key         text,
  provider_analysis_id text,
  provider_model       text,
  provider_version     text,
  result               jsonb,
  raw                  jsonb,
  error_code           text check (error_code in ('indisponivel', 'foto_recusada', 'tempo_esgotado', 'limite_de_uso', 'desligada', 'resposta_invalida', 'interrompida')),
  requested_by         uuid,
  requested_at         timestamptz not null default now(),
  finished_at          timestamptz,
  primary key (unit_id, id),
  foreign key (unit_id, permit_id) references ptw.permit (unit_id, id),
  foreign key (unit_id, attachment_id) references ptw.attachment (unit_id, id),
  foreign key (unit_id, sent_sha256) references ptw.blob (unit_id, sha256),
  foreign key (unit_id, requested_by) references ptw.person (unit_id, id),
  check ((status = 'concluida') = (result is not null)),
  check ((status = 'falhou') = (error_code is not null)),
  check ((status = 'pendente') = (finished_at is null))
);
create index visual_analysis_permit_ix on ptw.visual_analysis (unit_id, permit_id, item_id, requested_at desc, id desc);
create index visual_analysis_attachment_ix on ptw.visual_analysis (unit_id, attachment_id, requested_at desc, id desc);
create index visual_analysis_pending_ix on ptw.visual_analysis (unit_id, requested_at) where status = 'pendente';

-- Linha imutável, exceto a transição única pendente → concluida/falhou (e só nas colunas do resultado).
create function ptw.visual_analysis_guard() returns trigger language plpgsql as $$
declare per_photo integer; per_day integer; lim integer := coalesce(nullif(ptw.ctx('visual_daily_limit'), '')::integer, 500);
begin
  if tg_op = 'DELETE' then raise exception 'visual_analysis é somente inclusão' using errcode = 'PTW01'; end if;
  if tg_op = 'INSERT' then
    if not ptw.integration_enabled(new.unit_id, 'visao') then
      raise exception 'A análise visual não está habilitada nesta unidade' using errcode = 'PTW35';
    end if;
    new.status := 'pendente'; new.result := null; new.raw := null; new.error_code := null; new.finished_at := null;
    new.requested_by := coalesce(ptw.current_person(), new.requested_by);
    new.requested_at := now();
    if exists (select 1 from ptw.permit p where p.unit_id = new.unit_id and p.id = new.permit_id and p.state in ('encerrada', 'cancelada')) then
      raise exception 'PT encerrada ou cancelada: não se pede análise' using errcode = 'PTW35';
    end if;
    if not exists (select 1 from ptw.attachment a where a.unit_id = new.unit_id and a.id = new.attachment_id
                    and a.permit_id = new.permit_id and a.item_id = new.item_id and a.kind = 'foto') then
      raise exception 'A foto não é anexo deste item da PT' using errcode = 'PTW35';
    end if;
    select count(*) into per_photo from ptw.visual_analysis v
     where v.unit_id = new.unit_id and v.attachment_id = new.attachment_id and v.status <> 'pendente';
    if exists (select 1 from ptw.visual_analysis v where v.unit_id = new.unit_id and v.attachment_id = new.attachment_id and v.status = 'pendente') then
      raise exception 'Já há uma análise em andamento para esta foto' using errcode = 'PTW36';
    end if;
    if per_photo >= 3 then raise exception 'Limite de 3 análises por foto' using errcode = 'PTW36'; end if;
    select count(*) into per_day from ptw.visual_analysis v where v.unit_id = new.unit_id and v.requested_at >= date_trunc('day', now());
    if per_day >= lim then raise exception 'Limite diário de análises da unidade (%)', lim using errcode = 'PTW36'; end if;
    return new;
  end if;
  if old.status <> 'pendente' or new.status = 'pendente'
     or (to_jsonb(new) - array['status','result','raw','error_code','finished_at','provider_key','provider_analysis_id','provider_model','provider_version'])
        is distinct from
        (to_jsonb(old) - array['status','result','raw','error_code','finished_at','provider_key','provider_analysis_id','provider_model','provider_version']) then
    raise exception 'visual_analysis só muda uma vez, de pendente para concluída ou falha' using errcode = 'PTW01';
  end if;
  new.finished_at := now();
  return new;
end $$;
create trigger visual_analysis_guard before insert or update or delete on ptw.visual_analysis
  for each row execute function ptw.visual_analysis_guard();

create table ptw.visual_review (
  unit_id        uuid not null,
  id             uuid not null default uuidv7(),
  permit_id      uuid not null,
  analysis_id    uuid not null,
  evaluation_key text not null check (evaluation_key ~ '^[a-z][a-z0-9_]{1,40}$'),
  decision       ptw.visual_decision not null,
  note           text check (note is null or length(btrim(note)) between 1 and 500),
  reviewed_by    uuid not null,
  reviewed_at    timestamptz not null default now(),
  primary key (unit_id, id),
  foreign key (unit_id, analysis_id) references ptw.visual_analysis (unit_id, id),
  foreign key (unit_id, permit_id) references ptw.permit (unit_id, id),
  foreign key (unit_id, reviewed_by) references ptw.person (unit_id, id)
);
create index visual_review_ix on ptw.visual_review (unit_id, analysis_id, evaluation_key, id desc);
create trigger visual_review_frozen before update or delete on ptw.visual_review
  for each row execute function ptw.forbid_change();

-- Conferir: só análise concluída, só avaliação que existe nela (`conferir`) ou a chave especial
-- `nova_foto` (manter a foto mesmo com a sugestão de refazer); descartar exige motivo (5+ caracteres).
create function ptw.visual_review_guard() returns trigger language plpgsql as $$
declare a record; ok boolean;
begin
  select v.status, v.result, v.permit_id into a from ptw.visual_analysis v where v.unit_id = new.unit_id and v.id = new.analysis_id;
  if not found or a.permit_id <> new.permit_id or a.status <> 'concluida' then
    raise exception 'Só se confere uma análise concluída desta PT' using errcode = 'PTW37';
  end if;
  if new.evaluation_key = 'nova_foto' then
    ok := coalesce((a.result ->> 'requestNewPhoto')::boolean, false);
  else
    ok := exists (select 1 from jsonb_array_elements(a.result -> 'evaluations') e
                   where e ->> 'key' = new.evaluation_key and e ->> 'state' = 'conferir');
  end if;
  if not ok then raise exception 'Esta verificação não pede conferência' using errcode = 'PTW37'; end if;
  if exists (select 1 from ptw.permit p where p.unit_id = new.unit_id and p.id = new.permit_id and p.state in ('encerrada', 'cancelada')) then
    raise exception 'PT encerrada ou cancelada: não se confere' using errcode = 'PTW37';
  end if;
  if (new.decision = 'descartado' or new.evaluation_key = 'nova_foto') and length(btrim(coalesce(new.note, ''))) < (case when new.evaluation_key = 'nova_foto' then 10 else 5 end) then
    raise exception 'Explique o motivo (descartar um ponto ou manter a foto exige justificativa)' using errcode = 'PTW37';
  end if;
  if new.evaluation_key = 'nova_foto' and new.decision <> 'descartado' then
    raise exception 'Manter a foto é registrado como descartado' using errcode = 'PTW37';
  end if;
  new.reviewed_by := coalesce(ptw.current_person(), new.reviewed_by);
  new.reviewed_at := now();
  return new;
end $$;
create trigger visual_review_guard before insert on ptw.visual_review
  for each row execute function ptw.visual_review_guard();

-- Análise vigente de cada foto da resposta e conferência vigente de cada ponto.
create function ptw.visual_latest(p_unit uuid, p_attachment uuid) returns ptw.visual_analysis
  language sql stable as $$
  select v from ptw.visual_analysis v where v.unit_id = p_unit and v.attachment_id = p_attachment
   order by v.requested_at desc, v.id desc limit 1
$$;
create function ptw.visual_decision_of(p_unit uuid, p_analysis uuid, p_key text) returns ptw.visual_decision
  language sql stable as $$
  select r.decision from ptw.visual_review r where r.unit_id = p_unit and r.analysis_id = p_analysis and r.evaluation_key = p_key
   order by r.id desc limit 1
$$;

-- Dispensa válida: a resposta traz "skip" com justificativa (10+) e o item permite seguir sem análise.
create function ptw.visual_skipped(it jsonb, v jsonb) returns boolean language sql immutable as $$
  select coalesce((it ->> 'allowSkip')::boolean, true) and length(btrim(coalesce(v -> 'skip' ->> 'reason', ''))) >= 10
$$;

-- O que falta no item (nulo = completo). Chamada por permit_missing quando o item é verificacao_visual.
create function ptw.visual_missing(p_unit uuid, it jsonb, v jsonb) returns text language plpgsql stable as $$
declare
  nm text := coalesce(it ->> 'label', it ->> 'id'); req boolean := coalesce((it ->> 'required')::boolean, false);
  need integer := greatest(1, coalesce((it ->> 'min')::integer, 1)); f text; a ptw.visual_analysis; e jsonb;
  files jsonb := coalesce(v -> 'files', '[]'); usable integer := 0; pol text; kept boolean;
begin
  if v is not null and v ->> 't' is distinct from 'verificacao_visual' then v := null; end if;
  if v is null or (jsonb_array_length(files) = 0 and v -> 'skip' is null) then
    return case when req then nm end;
  end if;
  if ptw.visual_skipped(it, v) then return null; end if;
  for f in select jsonb_array_elements_text(files) loop
    a := ptw.visual_latest(p_unit, f::uuid);
    if a.id is null or a.status = 'pendente' then return nm || ': aguardando a análise da foto'; end if;
    if a.status = 'falhou' then return nm || ': a análise falhou (tentar de novo ou seguir sem análise)'; end if;
    kept := ptw.visual_decision_of(p_unit, a.id, 'nova_foto') is not null;
    if coalesce((a.result ->> 'requestNewPhoto')::boolean, false) and not kept then continue; end if;
    for e in select * from jsonb_array_elements(a.result -> 'evaluations') loop
      continue when e ->> 'state' <> 'conferir';
      pol := coalesce(it -> 'policy' ->> (e ->> 'key'), 'confirm');
      if pol <> 'info' and ptw.visual_decision_of(p_unit, a.id, e ->> 'key') is null then
        return 'Falta conferir: ' || coalesce(e ->> 'label', e ->> 'key');
      end if;
    end loop;
    usable := usable + 1;
  end loop;
  if usable < need then
    return nm || ': tirar nova foto' || case when jsonb_array_length(files) < need then ' (' || jsonb_array_length(files) || ' de ' || need || ')' else '' end;
  end if;
  return null;
end $$;

-- O que impede a etapa: ponto de política `block` confirmado por uma pessoa.
create function ptw.visual_blocker(p_unit uuid, it jsonb, v jsonb) returns text language plpgsql stable as $$
declare f text; a ptw.visual_analysis; e jsonb;
begin
  if v is null or v ->> 't' is distinct from 'verificacao_visual' or ptw.visual_skipped(it, v) then return null; end if;
  for f in select jsonb_array_elements_text(coalesce(v -> 'files', '[]')) loop
    a := ptw.visual_latest(p_unit, f::uuid);
    continue when a.id is null or a.status <> 'concluida';
    for e in select * from jsonb_array_elements(a.result -> 'evaluations') loop
      if e ->> 'state' = 'conferir' and it -> 'policy' ->> (e ->> 'key') = 'block'
         and ptw.visual_decision_of(p_unit, a.id, e ->> 'key') = 'confirmado' then
        return coalesce(e ->> 'label', e ->> 'key') || ' confirmado: impede a etapa';
      end if;
    end loop;
  end loop;
  return null;
end $$;

-- Versão ativa com item de análise visual só com a integração habilitada na unidade (PTW35).
create function ptw.visual_template_guard() returns trigger language plpgsql as $$
begin
  if new.status = 'ativa' and (tg_op = 'INSERT' or old.status is distinct from 'ativa')
     and exists (select 1 from ptw.form_items(new.form) f where f.item ->> 'kind' = 'verificacao_visual')
     and not ptw.integration_enabled(new.unit_id, 'visao') then
    raise exception 'Habilite a análise visual em Configuração › Integrações antes de ativar esta versão' using errcode = 'PTW35';
  end if;
  return new;
end $$;
create trigger visual_template_guard before insert or update on ptw.template_version
  for each row execute function ptw.visual_template_guard();

-- Pedir análise e conferir tocam a PT como qualquer filho dela (rascunho só do autor; muda `changed_at`).
create trigger touch_permit before insert on ptw.visual_analysis for each row execute function ptw.permit_touch();
create trigger touch_permit before insert on ptw.visual_review for each row execute function ptw.permit_touch();

-- Publicação 30/11/2026: Verificação visual de painéis por foto (SPEC 020).
-- Tabelas unit_integration, visual_analysis e visual_review (só-inclusão), funções visual_*, gatilhos, auditoria,
-- RLS e permissões, e as funções do formulário que passam a conhecer o item `verificacao_visual`.
-- Atualização para um banco que já roda a publicação de 28/11/2026. Rodar como dono (postgres do Supabase), numa
-- transação só, ANTES do push. Não altera dados existentes. Não é reexecutável.
-- A integração nasce DESLIGADA em toda unidade (nenhuma linha em unit_integration).
begin;
set local search_path = ptw, public;
set local lock_timeout = '10s';

-- 1) Tabelas, tipos, gatilhos e funções da verificação visual (db/schema/47_visao.sql)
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

-- 2) Auditoria dos eventos novos (db/schema/50_auditoria.sql)
-- ---------- Verificação visual (SPEC 020) ----------
-- Eventos próprios (o resultado bruto do provedor nunca entra na trilha, só o resumo por estado).
create function ptw.visual_audit() returns trigger
  language plpgsql security definer set search_path = ptw, pg_catalog as $$
declare rv integer; act text; txt text; dat jsonb; resumo jsonb; lbl text;
begin
  if tg_table_name = 'visual_analysis' then
    select p.revision into rv from ptw.permit p where p.unit_id = new.unit_id and p.id = new.permit_id;
    if tg_op = 'INSERT' then
      act := 'anexo.analise.solicitada'; txt := 'Análise visual solicitada: ' || new.item_id;
      dat := jsonb_build_object('item', new.item_id, 'anexo', new.attachment_id, 'sha256_enviado', encode(new.sent_sha256, 'hex'), 'analise', new.analysis_key);
    elsif new.status = 'concluida' then
      select jsonb_object_agg(k, n) into resumo from (select e ->> 'state' k, count(*) n from jsonb_array_elements(new.result -> 'evaluations') e group by 1) t;
      act := 'anexo.analise.concluida'; txt := 'Análise visual concluída: ' || new.item_id;
      dat := jsonb_strip_nulls(jsonb_build_object('item', new.item_id, 'anexo', new.attachment_id, 'provedor', new.provider_key, 'modelo', new.provider_model,
        'versao', new.provider_version, 'analise_id', new.provider_analysis_id, 'resumo', resumo, 'pedir_nova_foto', new.result -> 'requestNewPhoto'));
    else
      act := 'anexo.analise.falhou'; txt := 'Análise visual falhou: ' || new.item_id || ' (' || new.error_code || ')';
      dat := jsonb_build_object('item', new.item_id, 'anexo', new.attachment_id, 'causa', new.error_code);
    end if;
    perform ptw.audit_emit(new.unit_id, act, new.status <> 'falhou', txt, dat, new.permit_id, rv, null, 'visual_analysis', new.id);
  else
    select p.revision into rv from ptw.permit p where p.unit_id = new.unit_id and p.id = new.permit_id;
    select coalesce(e ->> 'label', e ->> 'key'), v.item_id into lbl, txt
      from ptw.visual_analysis v left join lateral (select e from jsonb_array_elements(v.result -> 'evaluations') e where e ->> 'key' = new.evaluation_key) x(e) on true
     where v.unit_id = new.unit_id and v.id = new.analysis_id;
    lbl := coalesce(lbl, case when new.evaluation_key = 'nova_foto' then 'Foto mantida' else new.evaluation_key end);
    dat := jsonb_strip_nulls(jsonb_build_object('item', txt, 'analise', new.analysis_id, 'verificacao', new.evaluation_key, 'decisao', new.decision, 'motivo', new.note));
    perform ptw.audit_emit(new.unit_id, 'anexo.analise.conferida', true,
      case when new.evaluation_key = 'nova_foto' then 'Foto mantida mesmo com a sugestão de refazer'
           else lbl || ': ' || case new.decision when 'confirmado' then 'confirmado' else 'não procede' end end,
      dat, new.permit_id, rv, null, 'visual_review', new.id);
  end if;
  return null;
end $$;
create trigger visual_analysis_audit after insert or update on ptw.visual_analysis for each row execute function ptw.visual_audit();
create trigger visual_review_audit after insert on ptw.visual_review for each row execute function ptw.visual_audit();

create function ptw.integration_audit() returns trigger
  language plpgsql security definer set search_path = ptw, pg_catalog as $$
begin
  if (tg_op = 'INSERT' and new.enabled) or (tg_op = 'UPDATE' and new.enabled is distinct from old.enabled) then
    perform ptw.audit_emit(new.unit_id, 'config.integracao.alterada', true,
      'Integração ' || new.key || (case when new.enabled then ' habilitada' else ' desabilitada' end),
      jsonb_build_object('integracao', new.key, 'de', case when tg_op = 'INSERT' then false else old.enabled end, 'para', new.enabled),
      null, null, null, 'unit_integration', null);
  end if;
  if new.last_test_at is not null and (tg_op = 'INSERT' or new.last_test_at is distinct from old.last_test_at) then
    perform ptw.audit_emit(new.unit_id, 'config.integracao.testada', new.last_test_ok,
      'Integração ' || new.key || ' testada: ' || case when new.last_test_ok then 'pronta' else 'sem resposta' end,
      jsonb_build_object('integracao', new.key, 'ok', new.last_test_ok), null, null, null, 'unit_integration', null);
  end if;
  return null;
end $$;
create trigger unit_integration_audit after insert or update on ptw.unit_integration for each row execute function ptw.integration_audit();


-- 3) O formulário passa a validar, exigir e bloquear o item `verificacao_visual` (db/schema/40_formulario.sql)
create or replace function ptw.form_item_problem(i jsonb, child boolean) returns text
  language plpgsql immutable parallel safe as $$
declare k text := i ->> 'kind'; nm text := coalesce(i ->> 'label', i ->> 'id', 'item'); c jsonb; n integer;
begin
  if jsonb_typeof(i) is distinct from 'object' then return 'item que não é objeto'; end if;
  if coalesce(i ->> 'id', '') !~ '^[A-Za-z0-9_.:-]{1,64}$' then return nm || ': id inválido'; end if;
  if jsonb_typeof(i -> 'label') is distinct from 'string' then return nm || ': rótulo ausente'; end if;
  if not ptw.jopt(i, 'required', 'boolean') then return nm || ': "required" não é sim/não'; end if;
  if i ? 'showWhen' and (jsonb_typeof(i -> 'showWhen' -> 'itemId') is distinct from 'string'
                         or jsonb_typeof(i -> 'showWhen' -> 'anyOf') is distinct from 'array') then
    return nm || ': condição de exibição inválida';
  end if;
  if child and k not in ('texto', 'numero', 'horario', 'marcacao', 'verificacao') then
    return nm || ': tipo ' || coalesce(k, '?') || ' não entra em grupo';
  end if;
  case k
    when 'texto' then
      if not ptw.jopt(i, 'long', 'boolean') then return nm || ': "long" inválido'; end if;
    when 'aviso' then
      if jsonb_typeof(i -> 'text') is distinct from 'string' then return nm || ': aviso sem texto'; end if;
    when 'numero' then
      if not (ptw.jopt(i, 'unit', 'string') and ptw.jopt(i, 'negative', 'boolean')
              and ptw.jopt(i, 'min', 'number?') and ptw.jopt(i, 'max', 'number?') and ptw.jopt(i, 'decimals', 'number')) then
        return nm || ': campos do número inválidos';
      end if;
      if i ? 'decimals' and (i ->> 'decimals')::numeric not in (0, 1, 2, 3, 4) then return nm || ': casas decimais de 0 a 4'; end if;
      if jsonb_typeof(i -> 'min') = 'number' and jsonb_typeof(i -> 'max') = 'number'
         and (i ->> 'min')::numeric > (i ->> 'max')::numeric then return nm || ': mínimo maior que o máximo'; end if;
    when 'horario' then
      if not ptw.jopt(i, 'seconds', 'boolean') then return nm || ': "seconds" inválido'; end if;
    when 'marcacao' then
      if not (ptw.jopt(i, 'options', 'array') and ptw.jopt(i, 'listId', 'string') and ptw.jopt(i, 'multiple', 'boolean')
              and ptw.jopt(i, 'other', 'boolean')) then return nm || ': campos da marcação inválidos'; end if;
      if i ? 'listId' and not ptw.is_uuid(i ->> 'listId') then return nm || ': lista inválida'; end if;
      if exists (select 1 from jsonb_array_elements(coalesce(i -> 'options', '[]')) o
                  where jsonb_typeof(o -> 'id') is distinct from 'string') then return nm || ': opção sem id'; end if;
      if exists (select 1 from jsonb_array_elements(coalesce(i -> 'options', '[]')) o where not ptw.jopt(o, 'blocks', 'boolean')) then
        return nm || ': "blocks" da opção não é sim/não';
      end if;
      if not ptw.jopt(i, 'blockOptionIds', 'array')
         or exists (select 1 from jsonb_array_elements(coalesce(i -> 'blockOptionIds', '[]')) b
                     where jsonb_typeof(b) is distinct from 'string' or not ptw.is_uuid(b #>> '{}')) then
        return nm || ': opções que impedem inválidas';
      end if;
      if jsonb_array_length(coalesce(i -> 'blockOptionIds', '[]')) > 0 and not i ? 'listId' then
        return nm || ': opções da lista que impedem sem lista';
      end if;
    when 'verificacao' then
      if coalesce(i ->> 'answers', '') not in ('sim_nao_na', 'sim_nao', 'confirmo', 'lista') then return nm || ': respostas inválidas'; end if;
      if (i ->> 'answers' = 'lista') <> (i ? 'answerListId')
         or (i ? 'answerListId' and (jsonb_typeof(i -> 'answerListId') is distinct from 'string' or not ptw.is_uuid(i ->> 'answerListId'))) then
        return nm || ': lista de respostas inválida';
      end if;
      if jsonb_typeof(i -> 'lines') is distinct from 'array'
         or exists (select 1 from jsonb_array_elements(i -> 'lines') l
                     where jsonb_typeof(l -> 'id') is distinct from 'string' or not ptw.jopt(l, 'blockOn', 'array')
                        or not ptw.jopt(l, 'noteOn', 'array')
                        or exists (select 1 from jsonb_array_elements(coalesce(l -> 'blockOn', '[]') || coalesce(l -> 'noteOn', '[]')) a
                                    where case when i ->> 'answers' = 'lista'
                                               then jsonb_typeof(a) is distinct from 'string' or not ptw.is_uuid(a #>> '{}')
                                               else coalesce(a #>> '{}', '') not in ('sim', 'nao', 'na', 'confirmo') end))
      then
        return nm || ': linhas inválidas';
      end if;
    when 'anexo' then
      if jsonb_typeof(i -> 'accept') is distinct from 'array'
         or exists (select 1 from jsonb_array_elements_text(i -> 'accept') a where a not in ('foto', 'video', 'arquivo')) then
        return nm || ': tipos aceitos inválidos';
      end if;
      if not (ptw.jopt(i, 'min', 'number') and ptw.jopt(i, 'hint', 'string')) then return nm || ': campos do anexo inválidos'; end if;
    when 'verificacao_visual' then
      if coalesce(i ->> 'analysis', '') !~ '^[a-z][a-z0-9_]{1,40}$' then return nm || ': tipo de análise inválido'; end if;
      if not (ptw.jopt(i, 'hint', 'string') and ptw.jopt(i, 'allowSkip', 'boolean') and ptw.jopt(i, 'min', 'number') and ptw.jopt(i, 'max', 'number')) then
        return nm || ': campos da verificação visual inválidos';
      end if;
      if coalesce((i ->> 'min')::numeric, 1) not between 1 and 5 or coalesce((i ->> 'max')::numeric, 3) not between 1 and 5
         or coalesce((i ->> 'min')::numeric, 1) > coalesce((i ->> 'max')::numeric, 3)
         or coalesce((i ->> 'min')::numeric, 1) <> trunc(coalesce((i ->> 'min')::numeric, 1)) or coalesce((i ->> 'max')::numeric, 3) <> trunc(coalesce((i ->> 'max')::numeric, 3)) then
        return nm || ': fotos mínimas e máximas inválidas (1 a 5)';
      end if;
      if i ? 'policy' and (jsonb_typeof(i -> 'policy') <> 'object' or exists (
           select 1 from jsonb_each(i -> 'policy') e where e.key !~ '^[a-z][a-z0-9_]{1,40}$' or jsonb_typeof(e.value) <> 'string'
              or e.value #>> '{}' not in ('info', 'confirm', 'block'))) then
        return nm || ': política das verificações inválida';
      end if;
    when 'documento' then
      if not (ptw.jopt(i, 'pattern', 'string') and ptw.jopt(i, 'attach', 'boolean') and ptw.jopt(i, 'validity', 'boolean')) then
        return nm || ': campos do documento inválidos';
      end if;
      if i ? 'pattern' and btrim(i ->> 'pattern') = '' then return nm || ': formato vazio'; end if;
    when 'data' then
      if not (ptw.jopt(i, 'notBeforeToday', 'boolean') and (not i ? 'min' or ptw.iso_date(i ->> 'min') is not null)
              and (not i ? 'max' or ptw.iso_date(i ->> 'max') is not null)) then
        return nm || ': campos da data inválidos';
      end if;
      if ptw.iso_date(i ->> 'min') > ptw.iso_date(i ->> 'max') then return nm || ': data inicial depois da final'; end if;
    when 'pessoa' then
      if not (ptw.jopt(i, 'roleId', 'string') and ptw.jopt(i, 'mustBeEligible', 'boolean') and ptw.jopt(i, 'multiple', 'boolean')) then
        return nm || ': campos de pessoa inválidos';
      end if;
      if i ? 'roleId' and not ptw.is_uuid(i ->> 'roleId') then return nm || ': cargo inválido'; end if;
    when 'isolamento' then
      if not ptw.jopt(i, 'minRows', 'number') then return nm || ': mínimo de linhas inválido'; end if;
    when 'grupo' then
      if not ptw.jopt(i, 'minRows', 'number') then return nm || ': mínimo de linhas inválido'; end if;
      if jsonb_typeof(i -> 'columns') is distinct from 'array' then return nm || ': grupo sem colunas'; end if;
      for c in select * from jsonb_array_elements(i -> 'columns') loop
        if c ? 'showWhen' then return nm || ': coluna com condição'; end if;
        k := ptw.form_item_problem(c, true);
        if k is not null then return nm || ' › ' || k; end if;
      end loop;
      select count(*) - count(distinct x ->> 'id') into n from jsonb_array_elements(i -> 'columns') x;
      if n > 0 then return nm || ': id repetido dentro do grupo'; end if;
    else
      return nm || ': tipo de item desconhecido (' || coalesce(k, '?') || ')';
  end case;
  return null;
end $$;

create or replace function ptw.answer_problem(p_unit uuid, p_permit uuid, it jsonb, v jsonb, loc ltree) returns text
  language plpgsql stable as $$
declare
  k text := it ->> 'kind'; nm text := coalesce(it ->> 'label', it ->> 'id'); x jsonb; s text; n integer;
  today date; c jsonb; chi jsonb; p text;
begin
  if k = 'aviso' then return nm || ': aviso não tem resposta'; end if;
  if v ->> 't' is distinct from k then return nm || ': resposta de ' || coalesce(v ->> 't', '?') || ' para item de ' || k; end if;
  case k
    when 'texto' then
      if jsonb_typeof(v -> 'v') is distinct from 'string' then return nm || ': texto inválido'; end if;
    when 'numero' then
      if jsonb_typeof(v -> 'v') is distinct from 'number' then return nm || ': número inválido'; end if;
      if not coalesce((it ->> 'negative')::boolean, false) and (v ->> 'v')::numeric < 0 then return nm || ': número negativo'; end if;
      if scale((v ->> 'v')::numeric) > coalesce((it ->> 'decimals')::integer, 4) then return nm || ': casas decimais demais'; end if;
    when 'horario' then
      s := '^([01][0-9]|2[0-3]):[0-5][0-9]' || (case when coalesce((it ->> 'seconds')::boolean, false) then ':[0-5][0-9]' else '' end) || '$';
      if jsonb_typeof(v -> 'v') is distinct from 'string' or v ->> 'v' !~ s then return nm || ': horário inválido'; end if;
    when 'marcacao' then
      if jsonb_typeof(v -> 'ids') is distinct from 'array' or not ptw.jopt(v, 'other', 'string') then return nm || ': marcação inválida'; end if;
      if not coalesce((it ->> 'multiple')::boolean, false) and jsonb_array_length(v -> 'ids') > 1 then return nm || ': só uma opção'; end if;
      if v ? 'other' and not coalesce((it ->> 'other')::boolean, false) then return nm || ': "outro" não é aceito'; end if;
      select o into s from jsonb_array_elements_text(v -> 'ids') o
       where not exists (select 1 from jsonb_array_elements(coalesce(it -> 'options', '[]')) e where e ->> 'id' = o)
         and not (it ? 'listId' and ptw.is_uuid(o) and exists (select 1 from ptw.option_item oi
                   where oi.unit_id = p_unit and oi.list_id = (it ->> 'listId')::uuid and oi.id = o::uuid))
       limit 1;
      if found then return nm || ': opção inexistente (' || s || ')'; end if;
    when 'verificacao' then
      if jsonb_typeof(v -> 'lines') is distinct from 'object' then return nm || ': verificação inválida'; end if;
      select l.key into s from jsonb_each(v -> 'lines') l
       where not exists (select 1 from jsonb_array_elements(it -> 'lines') e where e ->> 'id' = l.key)
          or case when it ->> 'answers' = 'lista'
                  then not exists (select 1 from ptw.option_item oi where oi.unit_id = p_unit
                              and oi.list_id = (it ->> 'answerListId')::uuid
                              and oi.id = case when ptw.is_uuid(l.value ->> 'a') then (l.value ->> 'a')::uuid end)
                  else coalesce(l.value ->> 'a', '') not in (select unnest(case it ->> 'answers' when 'sim_nao_na' then array['sim', 'nao', 'na']
                                                                 when 'sim_nao' then array['sim', 'nao'] else array['confirmo'] end)) end
          or not ptw.jopt(l.value, 'note', 'string')
       limit 1;
      if found then return nm || ': linha ou resposta inválida (' || s || ')'; end if;
    when 'anexo' then
      p := ptw.files_problem(p_unit, p_permit, v -> 'files', it -> 'accept');
      if p is not null then return nm || ': ' || p; end if;
    when 'verificacao_visual' then
      p := ptw.files_problem(p_unit, p_permit, v -> 'files', '["foto"]'::jsonb);
      if p is not null then return nm || ': ' || p; end if;
      if jsonb_array_length(v -> 'files') > coalesce((it ->> 'max')::integer, 3) then return nm || ': fotos demais (até ' || coalesce(it ->> 'max', '3') || ')'; end if;
      if v ? 'skip' and (jsonb_typeof(v -> 'skip') <> 'object' or jsonb_typeof(v -> 'skip' -> 'reason') is distinct from 'string') then
        return nm || ': justificativa de seguir sem análise inválida';
      end if;
    when 'documento' then
      if jsonb_typeof(v -> 'code') is distinct from 'string' then return nm || ': código do documento inválido'; end if;
      p := ptw.files_problem(p_unit, p_permit, v -> 'files', null);
      if p is not null then return nm || ': ' || p; end if;
      if v ? 'validUntil' and ptw.iso_date(v ->> 'validUntil') is null then return nm || ': validade inválida (AAAA-MM-DD)'; end if;
    when 'data' then
      if ptw.iso_date(v ->> 'v') is null then return nm || ': data inválida (AAAA-MM-DD)'; end if;
    when 'pessoa' then
      if jsonb_typeof(v -> 'ids') is distinct from 'array' then return nm || ': pessoas inválidas'; end if;
      if not coalesce((it ->> 'multiple')::boolean, false) and jsonb_array_length(v -> 'ids') > 1 then return nm || ': só uma pessoa'; end if;
      select (now() at time zone u.timezone)::date into today from ptw.unit u where u.id = p_unit;
      for s in select jsonb_array_elements_text(v -> 'ids') loop
        if not ptw.is_uuid(s) or not exists (select 1 from ptw.person pe where pe.unit_id = p_unit and pe.id = s::uuid) then
          return nm || ': pessoa inexistente na unidade';
        end if;
        if it ? 'roleId' and not exists (select 1 from ptw.person_role pr where pr.unit_id = p_unit and pr.person_id = s::uuid
                                          and pr.role_id = (it ->> 'roleId')::uuid) then
          return nm || ': ' || (select name from ptw.person where unit_id = p_unit and id = s::uuid) || ' não tem o cargo pedido';
        end if;
        if coalesce((it ->> 'mustBeEligible')::boolean, false) then
          p := ptw.person_ineligible(p_unit, s::uuid, (it ->> 'roleId')::uuid, today, loc);
          if p is not null then
            return 'PTW08 ' || nm || ': ' || (select name from ptw.person where unit_id = p_unit and id = s::uuid) || ' não elegível (' || p || ')';
          end if;
        end if;
      end loop;
    when 'isolamento' then
      if jsonb_typeof(v -> 'rows') is distinct from 'array' then return nm || ': linhas inválidas'; end if;
      for x in select * from jsonb_array_elements(v -> 'rows') loop
        if jsonb_typeof(x -> 'id') is distinct from 'string' or jsonb_typeof(x -> 'point') is distinct from 'string'
           or jsonb_typeof(x -> 'method') is distinct from 'string' or jsonb_typeof(x -> 'lock') is distinct from 'string' then
          return nm || ': ponto fora do formato (id, point, method, lock)';
        end if;
        if x ? 'energy' and coalesce(x ->> 'energy', '') not in ('eletrica', 'mecanica', 'hidraulica', 'pneumatica', 'termica', 'quimica', 'gravitacional', 'outra') then
          return nm || ': tipo de energia inválido (' || coalesce(x ->> 'energy', '?') || ')';
        end if;
        if x ? 'zero' and coalesce(x ->> 'zero', '') not in ('sim', 'nao') then
          return nm || ': energia zero é "sim" ou "nao"';
        end if;
        if x ? 'assetId' and not (ptw.is_uuid(x ->> 'assetId') and exists (select 1 from ptw.permit_asset a
              where a.unit_id = p_unit and a.permit_id = p_permit and a.asset_id = (x ->> 'assetId')::uuid)) then
          return nm || ': o ativo do ponto ' || (x ->> 'point') || ' não é desta PT';
        end if;
        if x ? 'by' and not (ptw.is_uuid(x ->> 'by') and exists (select 1 from ptw.person pe where pe.unit_id = p_unit and pe.id = (x ->> 'by')::uuid)) then
          return nm || ': quem aplicou não existe no ponto ' || (x ->> 'point');
        end if;
      end loop;
      select count(*) - count(distinct r ->> 'id') into n from jsonb_array_elements(v -> 'rows') r;
      if n > 0 then return nm || ': linha repetida'; end if;
    when 'grupo' then
      if jsonb_typeof(v -> 'rows') is distinct from 'array' then return nm || ': linhas inválidas'; end if;
      for x in select * from jsonb_array_elements(v -> 'rows') loop
        if jsonb_typeof(x -> 'id') is distinct from 'string' or jsonb_typeof(x -> 'answers') is distinct from 'object' then
          return nm || ': linha do grupo inválida';
        end if;
        for s, c in select e.key, e.value from jsonb_each(x -> 'answers') e loop
          select ch into chi from jsonb_array_elements(it -> 'columns') ch where ch ->> 'id' = s;
          if not found then return nm || ': coluna inexistente (' || s || ')'; end if;
          p := ptw.answer_problem(p_unit, p_permit, chi, c, loc);
          if p is not null then return nm || ' › ' || p; end if;
        end loop;
      end loop;
      select count(*) - count(distinct r ->> 'id') into n from jsonb_array_elements(v -> 'rows') r;
      if n > 0 then return nm || ': linha repetida'; end if;
    else
      return nm || ': tipo de item desconhecido';
  end case;
  return null;
end $$;

create or replace function ptw.item_missing(it jsonb, v jsonb) returns text
  language plpgsql immutable as $$
declare
  k text := it ->> 'kind'; nm text := coalesce(it ->> 'label', it ->> 'id'); req boolean := coalesce((it ->> 'required')::boolean, false);
  n integer; need integer; code text; r jsonb; c jsonb; l jsonb; m text; a text; lack text[]; i integer := 0;
begin
  if v is not null and v ->> 't' is distinct from k then v := null; end if;
  case k
    when 'aviso' then return null;
    when 'texto', 'numero', 'data', 'horario' then
      if req and btrim(coalesce(v ->> 'v', '')) = '' then return nm; end if;
    when 'marcacao' then
      if req and jsonb_array_length(coalesce(v -> 'ids', '[]')) = 0 and btrim(coalesce(v ->> 'other', '')) = '' then return nm; end if;
    when 'pessoa' then
      if req and jsonb_array_length(coalesce(v -> 'ids', '[]')) = 0 then return nm; end if;
    when 'anexo' then
      n := jsonb_array_length(coalesce(v -> 'files', '[]'));
      if req and n < greatest(1, coalesce((it ->> 'min')::integer, 0)) then
        return case when coalesce((it ->> 'min')::integer, 0) > 1 then nm || ': ' || n || ' de ' || (it ->> 'min') else nm end;
      end if;
    when 'documento' then
      code := btrim(coalesce(v ->> 'code', ''));
      if code = '' and req then return nm; end if;
      if coalesce((it ->> 'attach')::boolean, false) and (code <> '' or req) and jsonb_array_length(coalesce(v -> 'files', '[]')) = 0 then
        return nm || ': anexar o documento';
      end if;
      if coalesce((it ->> 'validity')::boolean, false) and (code <> '' or req) and ptw.iso_date(v ->> 'validUntil') is null then
        return nm || ': validade';
      end if;
    when 'verificacao' then
      for l in select * from jsonb_array_elements(it -> 'lines') loop
        a := v -> 'lines' -> (l ->> 'id') ->> 'a';
        if a is null then
          if req then return nm || ': ' || (l ->> 'label'); end if;
        elsif coalesce(l -> 'noteOn', '[]') ? a and btrim(coalesce(v -> 'lines' -> (l ->> 'id') ->> 'note', '')) = '' then
          return (l ->> 'label') || ': justificar a resposta';
        end if;
      end loop;
    when 'isolamento' then
      n := jsonb_array_length(coalesce(v -> 'rows', '[]'));
      need := greatest(case when req then 1 else 0 end, coalesce((it ->> 'minRows')::integer, 0));
      if n < need then return case when need > 1 then nm || ': ' || n || ' de ' || need || ' pontos' else nm end; end if;
      for r in select * from jsonb_array_elements(coalesce(v -> 'rows', '[]')) loop
        i := i + 1;
        lack := array_remove(array[
          case when btrim(coalesce(r ->> 'point', '')) = '' then 'ponto' end,
          case when coalesce(r ->> 'energy', '') = '' then 'energia' end,
          case when btrim(coalesce(r ->> 'method', '')) = '' then 'método' end,
          case when btrim(coalesce(r ->> 'lock', '')) = '' then 'cadeado/etiqueta' end,
          case when coalesce(r ->> 'zero', '') = '' then 'energia zero' end,
          case when coalesce(r ->> 'by', '') = '' then 'aplicado por' end], null);
        if cardinality(lack) > 0 then return nm || ' · ponto ' || i || ': ' || array_to_string(lack, ', '); end if;
      end loop;
    when 'grupo' then
      n := jsonb_array_length(coalesce(v -> 'rows', '[]'));
      need := greatest(case when req then 1 else 0 end, coalesce((it ->> 'minRows')::integer, 0));
      if n < need then return case when need > 1 then nm || ': ' || n || ' de ' || need || ' linhas' else nm end; end if;
      for r in select * from jsonb_array_elements(coalesce(v -> 'rows', '[]')) loop
        i := i + 1;
        for c in select * from jsonb_array_elements(coalesce(it -> 'columns', '[]')) loop
          m := ptw.item_missing(c, r -> 'answers' -> (c ->> 'id'));
          if m is not null then return nm || ' · linha ' || i || ' · ' || m; end if;
        end loop;
      end loop;
    else null;
  end case;
  return null;
end $$;

create or replace function ptw.permit_blocker(p_unit uuid, p_permit uuid, p_stage_pos integer) returns text
  language plpgsql stable as $$
declare form jsonb; answers jsonb; stages jsonb; today date; loc ltree; r record; b text;
begin
  select ptw.permit_form(pm.unit_id, pm.id), (now() at time zone u.timezone)::date, l.path,
         (select jsonb_object_agg(st.id::text, st.position) from ptw.stage st where st.unit_id = pm.unit_id and st.version_id = pm.version_id)
    into form, today, loc, stages
    from ptw.permit pm
    join ptw.unit u on u.id = pm.unit_id
    join ptw.location l on l.unit_id = pm.unit_id and l.id = pm.location_id
   where pm.unit_id = p_unit and pm.id = p_permit;
  select jsonb_object_agg(item_id, value) into answers from ptw.permit_answer where unit_id = p_unit and permit_id = p_permit;
  if answers is null then return null; end if;
  for r in select f.item, f.stage_id from ptw.form_items(form) f where answers ? (f.item ->> 'id') loop
    continue when coalesce((stages ->> r.stage_id)::integer, 0) > p_stage_pos;
    continue when not ptw.answer_visible(answers, r.item -> 'showWhen');
    b := case when r.item ->> 'kind' = 'verificacao_visual' then ptw.visual_blocker(p_unit, r.item, answers -> (r.item ->> 'id'))
              else ptw.item_blocker(p_unit, r.item, answers -> (r.item ->> 'id'), today, loc) end;
    if b is not null then return b; end if;
  end loop;
  return null;
end $$;

create or replace function ptw.permit_missing(p_unit uuid, p_permit uuid, p_stage text) returns text
  language plpgsql stable as $$
declare form jsonb; answers jsonb; first_stage text; r record; m text;
begin
  select ptw.permit_form(pm.unit_id, pm.id),
         (select st.id::text from ptw.stage st where st.unit_id = pm.unit_id and st.version_id = pm.version_id order by st.position limit 1)
    into form, first_stage
    from ptw.permit pm where pm.unit_id = p_unit and pm.id = p_permit;
  select coalesce(jsonb_object_agg(item_id, value), '{}') into answers from ptw.permit_answer where unit_id = p_unit and permit_id = p_permit;
  for r in select f.item from ptw.form_items(form) f
            where coalesce(f.stage_id, first_stage) = p_stage loop
    continue when not ptw.answer_visible(answers, r.item -> 'showWhen');
    m := ptw.item_missing(r.item, answers -> (r.item ->> 'id'));
    if m is null and r.item ->> 'kind' = 'verificacao_visual' then m := ptw.visual_missing(p_unit, r.item, answers -> (r.item ->> 'id')); end if;
    if m is not null then return m; end if;
  end loop;
  return null;
end $$;

-- 4) Isolamento por unidade e permissões da API (db/schema/60_acesso.sql)
do $$
declare t text;
begin
  foreach t in array array['visual_analysis', 'visual_review', 'unit_integration'] loop
    execute format('alter table ptw.%I enable row level security', t);
    execute format('create policy unit_isolation on ptw.%I using (unit_id = (select ptw.current_unit()))
                    with check (unit_id = (select ptw.current_unit()))', t);
  end loop;
end $$;
grant select on ptw.visual_analysis, ptw.visual_review, ptw.unit_integration to ptw_app;
grant insert on ptw.visual_review to ptw_app;
grant insert, update (status, result, raw, error_code, finished_at, provider_key, provider_analysis_id, provider_model, provider_version) on ptw.visual_analysis to ptw_app;
grant insert, update (enabled, last_test_at, last_test_ok) on ptw.unit_integration to ptw_app;

commit;

-- Publicação 01/12/2026: Catálogo de Status da PT (SPEC 025).
-- Atualização para um banco que já roda a publicação de 01/12/2026 (2026-12-01-revisao-ux-ui.sql).
-- Rodar como dono (postgres do Supabase), em DUAS etapas: a primeira não pode estar na mesma transação da segunda
-- (um valor novo de enum só vale depois de confirmado). Não apaga nem altera dados existentes; pode ser rodado de novo.
--
-- ETAPA 1: valor novo do enum (rode sozinha e confirme).
alter type ptw.type_family add value if not exists 'status';

-- ETAPA 2: rode o restante, numa transação só.
begin;
set local search_path = ptw, public;
set local lock_timeout = '10s';

-- 1) Momento em que um status vale na etapa.
do $$ begin
  if not exists (select 1 from pg_type t join pg_namespace n on n.oid = t.typnamespace where n.nspname = 'ptw' and t.typname = 'status_moment') then
    create type ptw.status_moment as enum ('chegada', 'conclusao');
  end if;
end $$;

-- 2) Cor do Status da PT (paleta sem verde nem vermelho); só a família 'status' tem, e ela sempre tem.
alter table ptw.type_def add column if not exists color text
  constraint type_def_color_check check (color in ('azul', 'indigo', 'violeta', 'ciano', 'ambar', 'rosa', 'terracota', 'cinza'));
do $$ begin
  if not exists (select 1 from pg_constraint where conrelid = 'ptw.type_def'::regclass and conname = 'type_def_check1') then
    alter table ptw.type_def add constraint type_def_check1 check ((family = 'status') = (color is not null));
  end if;
end $$;

-- 3) Nomes do sistema recusados no Status da PT.
create or replace function ptw.status_label_reserved(p text) returns boolean
  language sql stable parallel safe
  return lower(public.unaccent(btrim(p))) = any (array[
    'rascunho', 'em analise', 'devolvida', 'emitida', 'ativa', 'suspensa', 'entregue', 'encerrada', 'cancelada', 'expirada',
    'trabalho liberado', 'trabalho nao liberado', 'liberado', 'nao liberado']);
create or replace function ptw.type_def_status_guard() returns trigger language plpgsql as $$
begin
  if new.family = 'status' and ptw.status_label_reserved(new.label) then
    raise exception 'Esse nome é de um estado do sistema; use um nome do seu processo' using errcode = '23514';
  end if;
  return new;
end $$;
drop trigger if exists type_def_status_guard on ptw.type_def;
create trigger type_def_status_guard before insert or update of label, family on ptw.type_def
  for each row execute function ptw.type_def_status_guard();

-- 4) Status de cada etapa da versão (congela com a versão; nenhuma regra lê esta tabela).
create table if not exists ptw.stage_status (
  unit_id    uuid not null,
  version_id uuid not null,
  stage_id   uuid not null,
  moment     ptw.status_moment not null,
  type_id    uuid not null,
  type_fam   ptw.type_family not null default 'status' check (type_fam = 'status'),
  position   smallint not null check (position between 0 and 2),
  primary key (unit_id, stage_id, moment, type_id),
  unique (unit_id, stage_id, moment, position) deferrable initially deferred,
  foreign key (unit_id, stage_id, version_id) references ptw.stage (unit_id, id, version_id) on delete cascade,
  foreign key (unit_id, version_id) references ptw.template_version (unit_id, id) on delete cascade,
  foreign key (unit_id, type_id, type_fam) references ptw.type_def (unit_id, id, family)
);
create index if not exists stage_status_version_ix on ptw.stage_status (unit_id, version_id);
create index if not exists stage_status_type_ix on ptw.stage_status (unit_id, type_id);
drop trigger if exists stage_status_guard on ptw.stage_status;
create trigger stage_status_guard before insert or update or delete on ptw.stage_status
  for each row execute function ptw.version_child_guard();
-- O gatilho de auditoria não pode ser apagado (ptw.audit_sql_drop): só é criado se ainda não existe.
do $$ begin
  if not exists (select 1 from pg_trigger where tgrelid = 'ptw.stage_status'::regclass and tgname = 'audit_row') then
    create trigger audit_row after insert or update or delete on ptw.stage_status for each row
      execute function ptw.audit_row('modelo.etapa.status.incluido', 'modelo.etapa.status.alterado', 'modelo.etapa.status.removido', 'Status da etapa', 'stage_id');
  end if;
end $$;

-- 5) Isolamento por unidade e permissões da API (como as demais tabelas de modelo).
alter table ptw.stage_status enable row level security;
drop policy if exists unit_isolation on ptw.stage_status;
create policy unit_isolation on ptw.stage_status using (unit_id = (select ptw.current_unit()))
  with check (unit_id = (select ptw.current_unit()));
grant select, insert, update, delete on ptw.stage_status to ptw_app;
revoke execute on function ptw.status_label_reserved(text), ptw.type_def_status_guard() from public;
grant execute on function ptw.status_label_reserved(text), ptw.type_def_status_guard() to ptw_app;

commit;

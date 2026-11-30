-- Publicação 30/11/2026 (2): minuto do sistema com várias instâncias (SPEC 021).
-- Tabela ptw.system_tick e função ptw.tick_claim: só uma instância da API faz o trabalho do minuto.
-- Atualização para um banco que já roda 2026-11-30-verificacao-visual.sql. Rodar como dono (postgres do
-- Supabase), numa transação só, ANTES do push. Não altera dados existentes. Não é reexecutável.
begin;
set local search_path = ptw, public;
set local lock_timeout = '10s';

create table ptw.system_tick (
  unit_id uuid primary key references ptw.unit (id),
  last_at timestamptz not null
);

create function ptw.tick_claim(p_every_ms integer) returns boolean
  language plpgsql as $$
declare ok boolean;
begin
  if ptw.current_unit() is null or p_every_ms < 1000 then
    raise exception 'Minuto do sistema: contexto ou intervalo inválido' using errcode = 'PTW14';
  end if;
  -- Folga de 2 s: as instâncias não batem o minuto no mesmo instante.
  insert into ptw.system_tick as t (unit_id, last_at) values (ptw.current_unit(), clock_timestamp())
  on conflict (unit_id) do update set last_at = excluded.last_at
    where t.last_at <= clock_timestamp() - make_interval(secs => greatest(p_every_ms - 2000, 0) / 1000.0)
  returning true into ok;
  return coalesce(ok, false);
end $$;

-- Isolamento por unidade e permissões da API (como as demais tabelas).
alter table ptw.system_tick enable row level security;
create policy unit_isolation on ptw.system_tick using (unit_id = (select ptw.current_unit()))
  with check (unit_id = (select ptw.current_unit()));
grant select on ptw.system_tick to ptw_app;
grant insert, update (last_at) on ptw.system_tick to ptw_app;
revoke execute on function ptw.tick_claim(integer) from public;
grant execute on function ptw.tick_claim(integer) to ptw_app;

commit;

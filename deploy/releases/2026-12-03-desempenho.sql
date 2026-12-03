-- Publicação 03/12/2026: otimizações de desempenho (SPEC 034, lote sem mudança de funcionalidade).
-- Atualização para um banco que já roda a publicação de 01/12/2026 (2026-12-01-status-da-pt.sql).
-- Rodar como dono (postgres do Supabase) ANTES do push. Só cria dois índices; não apaga nem altera dados;
-- pode ser rodado de novo. A criação trava gravações em PTs por instantes (tabela pequena).
-- Sem `concurrently` de propósito: o editor do Supabase envia o script num bloco e `concurrently` seria recusado.

begin;
set local lock_timeout = '10s';
create index if not exists permit_template_ix on ptw.permit (unit_id, template_id);
create index if not exists permit_version_ix on ptw.permit (unit_id, version_id);
commit;

-- Conferência (somente leitura): as duas linhas devem aparecer.
select c.relname as indice, i.indisvalid
  from pg_index i join pg_class c on c.oid = i.indexrelid
 where i.indrelid = 'ptw.permit'::regclass and c.relname in ('permit_template_ix', 'permit_version_ix');

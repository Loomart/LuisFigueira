-- ==========================================================
-- PÁGINAS EN CONSTRUCCIÓN (idempotent, NON-destructive).
-- Run once in Supabase -> SQL Editor. Safe to re-run.
-- Requiere haber ejecutado antes supabase/site_flags.sql.
-- Amplía los ids permitidos de site_flags con un interruptor por página
-- (build_home, build_portfolio, build_cv, build_certs, build_contact,
-- build_games, build_stories, build_crypto, build_genealogy, build_privacy).
-- Encendido = el público ve «en construcción»; el admin ve la página.
-- ==========================================================

alter table public.site_flags drop constraint if exists site_flags_id_check;
alter table public.site_flags add constraint site_flags_id_check
  check (id = 'montimel' or id like 'build\_%');

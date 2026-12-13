-- ==========================================================
-- GAME SETTINGS (idempotent, NON-destructive). Run once in
-- Supabase -> SQL Editor after security_fix.sql. Safe to re-run.
-- One row per game (id = game id), parameters in a jsonb column.
-- The valid keys and limits live in src/data/gameSettings.js; the app
-- clamps whatever it reads, so unknown/out-of-range values are harmless.
--   - anyone (anon) can READ (the public games need them)
--   - only users with the 'edit_content' permission can INSERT/UPDATE
-- Also upgrades the earlier version of this file (seconds_per_item /
-- items_per_game columns), keeping its values.
-- ==========================================================

create table if not exists public.game_settings (
  id text primary key,
  settings jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.game_settings add column if not exists settings jsonb not null default '{}'::jsonb;

-- Migrate the first version (whatIsIt only) and drop its columns.
do $$
begin
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'game_settings' and column_name = 'seconds_per_item') then
    update public.game_settings
    set settings = jsonb_build_object('seconds', seconds_per_item, 'rounds', items_per_game)
    where settings = '{}'::jsonb;
    alter table public.game_settings drop column seconds_per_item;
    alter table public.game_settings drop column items_per_game;
  end if;
end $$;

alter table public.game_settings drop constraint if exists game_settings_settings_check;
alter table public.game_settings
  add constraint game_settings_settings_check
  check (jsonb_typeof(settings) = 'object' and length(settings::text) < 2000);

alter table public.game_settings enable row level security;

drop policy if exists "Cualquiera puede leer ajustes de juegos" on public.game_settings;
create policy "Cualquiera puede leer ajustes de juegos"
on public.game_settings for select
using (true);

drop policy if exists "Staff crea ajustes de juegos" on public.game_settings;
create policy "Staff crea ajustes de juegos"
on public.game_settings for insert
with check (public.has_permission('edit_content'));

drop policy if exists "Staff edita ajustes de juegos" on public.game_settings;
create policy "Staff edita ajustes de juegos"
on public.game_settings for update
using (public.has_permission('edit_content'))
with check (public.has_permission('edit_content'));

-- Table privileges: RLS above does the real filtering; deletes are never allowed.
grant select on public.game_settings to anon, authenticated;
grant insert, update on public.game_settings to authenticated;
revoke delete on public.game_settings from anon, authenticated;

-- The editor role must actually carry 'edit_content' for has_permission() to pass.
update public.app_roles
set permissions = array_append(permissions, 'edit_content')
where role_name = 'editor' and not ('edit_content' = any (permissions));

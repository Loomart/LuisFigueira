-- ==========================================================
-- GAME SETTINGS (idempotent, NON-destructive). Run once in
-- Supabase -> SQL Editor after security_fix.sql. Safe to re-run.
-- Parametrization of the "¿Qué es?" game, edited from the admin panel.
--   - anyone (anon) can READ the settings (the public game needs them)
--   - only users with the 'edit_content' permission can UPDATE
-- ==========================================================

create table if not exists public.game_settings (
  id text primary key,
  seconds_per_item integer not null default 5 check (seconds_per_item between 1 and 60),
  items_per_game integer not null default 10 check (items_per_game between 1 and 60),
  updated_at timestamptz not null default now()
);

insert into public.game_settings (id) values ('whatIsIt')
on conflict (id) do nothing;

alter table public.game_settings enable row level security;

drop policy if exists "Cualquiera puede leer ajustes de juegos" on public.game_settings;
create policy "Cualquiera puede leer ajustes de juegos"
on public.game_settings for select
using (true);

drop policy if exists "Staff edita ajustes de juegos" on public.game_settings;
create policy "Staff edita ajustes de juegos"
on public.game_settings for update
using (public.has_permission('edit_content'))
with check (public.has_permission('edit_content'));

-- No insert/delete policies: the single row is created above.
revoke insert, delete on public.game_settings from anon, authenticated;

-- The editor role must actually carry 'edit_content' for has_permission() to pass.
update public.app_roles
set permissions = array_append(permissions, 'edit_content')
where role_name = 'editor' and not ('edit_content' = any (permissions));

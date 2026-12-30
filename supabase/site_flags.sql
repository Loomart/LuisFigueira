-- ==========================================================
-- SITE FLAGS / PATROCINIOS (idempotent, NON-destructive).
-- Run once in Supabase -> SQL Editor. Safe to re-run.
-- Interruptores públicos de la web. De momento solo 'montimel'
-- (botón del bote de miel). Sin fila = apagado.
--   - anyone (anon) can READ (the site needs to know what to show)
--   - only admins can INSERT/UPDATE (pestaña Patrocinios del panel)
-- ==========================================================

create table if not exists public.site_flags (
  id text primary key check (id in ('montimel')),
  enabled boolean not null default false,
  updated_at timestamptz not null default now()
);

alter table public.site_flags enable row level security;

drop policy if exists "Cualquiera lee interruptores" on public.site_flags;
create policy "Cualquiera lee interruptores"
on public.site_flags for select using (true);

drop policy if exists "Admin crea interruptores" on public.site_flags;
create policy "Admin crea interruptores"
on public.site_flags for insert with check (public.is_admin());

drop policy if exists "Admin edita interruptores" on public.site_flags;
create policy "Admin edita interruptores"
on public.site_flags for update
using (public.is_admin()) with check (public.is_admin());

grant select on public.site_flags to anon, authenticated;
grant insert, update on public.site_flags to authenticated;
revoke delete on public.site_flags from anon, authenticated;

insert into public.site_flags (id, enabled) values ('montimel', false)
on conflict (id) do nothing;

-- ==========================================================
-- SECURITY FIX (idempotent, NON-destructive: no DROP TABLE)
-- Run once in Supabase -> SQL Editor. Safe to re-run.
-- Fixes:
--   1. Any user could set their own role to 'admin' (profiles RLS)
--   2. Missing read/delete policies on messages for staff
--   3. users_with_permissions view exposed every profile to anon
--   4. Last admin could be demoted
-- ==========================================================

-- ---------- Helpers (fixed search_path, SECURITY DEFINER) ----------
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- True if the current user is admin or their role grants the permission.
create or replace function public.has_permission(perm text)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select public.is_admin() or exists (
    select 1
    from public.profiles p
    join public.app_roles r on r.role_name = p.role
    where p.id = auth.uid() and perm = any (r.permissions)
  );
$$;

-- ---------- 1. profiles: only admins may change profiles ----------
drop policy if exists "Usuarios pueden actualizar su propio perfil" on public.profiles;
drop policy if exists "Admins pueden actualizar cualquier perfil" on public.profiles;
drop policy if exists "Solo admins actualizan perfiles" on public.profiles;
create policy "Solo admins actualizan perfiles"
on public.profiles for update
using (public.is_admin())
with check (public.is_admin());

-- A user may only create their OWN profile and only as plain 'user'
-- (the on_auth_user_created trigger normally does this already).
drop policy if exists "Usuarios pueden crear su perfil" on public.profiles;
create policy "Usuarios pueden crear su perfil"
on public.profiles for insert
with check (auth.uid() = id and role = 'user');

-- Defense in depth: even if a policy is loosened later, only admins
-- (or the service role / SQL editor, where auth.uid() is null) change roles,
-- and the last admin can never be demoted.
create or replace function public.guard_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role then
    if auth.uid() is not null and not public.is_admin() then
      raise exception 'Solo un administrador puede cambiar roles.' using errcode = '42501';
    end if;
    if old.role = 'admin' and new.role <> 'admin'
       and (select count(*) from public.profiles where role = 'admin') <= 1 then
      raise exception 'No se puede quitar el último administrador.' using errcode = '22023';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists guard_profile_role on public.profiles;
create trigger guard_profile_role
before update on public.profiles
for each row execute procedure public.guard_profile_role();

-- ---------- 2. messages: staff read/delete by permission ----------
drop policy if exists "Staff puede leer mensajes" on public.messages;
create policy "Staff puede leer mensajes"
on public.messages for select
using (public.has_permission('view_messages'));

drop policy if exists "Staff puede borrar mensajes" on public.messages;
create policy "Staff puede borrar mensajes"
on public.messages for delete
using (public.has_permission('delete_messages'));

-- ---------- 3. view must respect the caller's RLS (Postgres 15+) ----------
alter view public.users_with_permissions set (security_invoker = true);
revoke all on public.users_with_permissions from anon;

-- ---------- Verify (run separately) ----------
-- select policyname, cmd from pg_policies
--   where tablename in ('profiles','messages') order by tablename, cmd;

-- ==========================================================
-- SECURITY FIX (idempotent, NON-destructive: no DROP TABLE)
-- Run once in Supabase -> SQL Editor. Safe to re-run.
-- Fixes:
--   1. Any user could set their own role to 'admin' (profiles RLS)
--   2. Missing read/delete policies on messages for staff
--   3. users_with_permissions view exposed every profile to anon
--   4. Last admin could be demoted
--   5. messages: no length limits and the rate limit could be dodged by changing the email
--   6. security definer functions without a fixed search_path; RPC open to anon
--   (Run this file BEFORE game_settings.sql: that one uses has_permission().)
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

-- ---------- 4. messages: length limits ----------
-- NOT VALID: checks only NEW rows, so old messages that break a limit cannot make this script fail.
-- Keep in sync with maxLength in src/pages/Contact/index.jsx.
alter table public.messages drop constraint if exists messages_name_len;
alter table public.messages add constraint messages_name_len
  check (char_length(btrim(name)) between 1 and 100) not valid;

alter table public.messages drop constraint if exists messages_email_len;
alter table public.messages add constraint messages_email_len
  check (char_length(email) between 3 and 254 and position('@' in email) > 1) not valid;

alter table public.messages drop constraint if exists messages_message_len;
alter table public.messages add constraint messages_message_len
  check (char_length(btrim(message)) between 1 and 5000) not valid;

-- ---------- 5. contact rate limit: per email (as before) + GLOBAL, fixed search_path ----------
-- The per-email limit is dodged by changing the email on every request, so also cap the total:
-- at most 30 messages per hour in the whole table (a portfolio never gets that many legitimately).
create or replace function public.enforce_contact_rate()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if exists (
    select 1 from public.messages m
    where m.email = new.email and m.created_at > now() - interval '60 seconds'
  ) then
    raise exception 'Por favor espera 60s antes de enviar de nuevo.' using errcode = '22023';
  end if;

  if (
    select count(*) from public.messages m
    where m.email = new.email and m.created_at > now() - interval '1 day'
  ) >= 5 then
    raise exception 'Has alcanzado el límite diario de envíos.' using errcode = '22023';
  end if;

  if (
    select count(*) from public.messages m
    where m.created_at > now() - interval '1 hour'
  ) >= 30 then
    raise exception 'Demasiados mensajes en este momento. Inténtalo más tarde.' using errcode = '22023';
  end if;

  if coalesce(trim(new.hp), '') <> '' then
    raise exception 'Protección anti-spam activada.' using errcode = '22023';
  end if;

  return new;
end;
$$;

-- ---------- 6. get_current_permissions: fixed search_path, no anon access ----------
-- (The front end does not call this RPC; it only returns the caller's own row anyway.)
alter function public.get_current_permissions() set search_path = public;
revoke execute on function public.get_current_permissions() from public, anon;
grant execute on function public.get_current_permissions() to authenticated;

-- ---------- Verify (run separately) ----------
-- select policyname, cmd from pg_policies
--   where tablename in ('profiles','messages') order by tablename, cmd;
-- select conname from pg_constraint where conrelid = 'public.messages'::regclass and conname like 'messages_%_len';
-- select proname, proconfig from pg_proc where proname in ('enforce_contact_rate','get_current_permissions');

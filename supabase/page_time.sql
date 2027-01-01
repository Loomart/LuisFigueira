-- ==========================================================
-- TIEMPO POR SECCIÓN (idempotente, NO destructivo).
-- Ejecútalo una vez en Supabase -> SQL Editor DESPUÉS de security_fix.sql
-- (usa public.is_admin()). Se puede repetir sin problema.
--
-- Qué guarda: por cada visita (un identificador al azar que vive solo en la
-- memoria de la pestaña: no hay cookie ni almacenamiento) y sección, los
-- segundos con la pestaña visible. Si quien visita ha iniciado sesión, se
-- guarda también el id de su cuenta. Nada de IP, ni textos, ni nombres.
--   - Nadie lee la tabla directamente (RLS sin políticas).
--   - Se escribe con track_time() (cualquiera) y se lee con time_report() (solo admin).
--   - Al borrar una cuenta se borra su actividad (on delete cascade).
--
-- Mantén la lista de secciones en sintonía con src/lib/activity.js.
-- ==========================================================

create table if not exists public.page_time (
  session_id uuid not null,
  section text not null,
  detail text not null default '',
  user_id uuid references auth.users (id) on delete cascade,
  seconds integer not null default 0,
  first_at timestamptz not null default now(),
  last_at timestamptz not null default now(),
  primary key (session_id, section, detail)
);

create index if not exists page_time_last_at_idx on public.page_time (last_at);
create index if not exists page_time_user_idx on public.page_time (user_id) where user_id is not null;

alter table public.page_time enable row level security;
-- Sin políticas a propósito: solo se accede con las funciones de abajo.
revoke all on public.page_time from anon, authenticated;

-- ---------- Escribir (cualquiera, con topes) ----------
create or replace function public.track_time(
  p_session uuid,
  p_section text,
  p_detail text default '',
  p_seconds integer default 0
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  secs integer := least(greatest(coalesce(p_seconds, 0), 0), 120);
  det text := coalesce(p_detail, '');
begin
  if p_session is null or secs = 0 then return; end if;
  if p_section not in ('about', 'portfolio', 'cv', 'certifications', 'ai', 'music', 'agriculture', 'fuel', 'building', 'f1', 'contact',
                       'games', 'stories', 'crypto', 'genealogy', 'privacy', 'other') then
    return;
  end if;
  if det !~ '^[A-Za-z0-9_-]{0,40}$' then return; end if;

  insert into public.page_time as t (session_id, section, detail, user_id, seconds)
  values (p_session, p_section, det, auth.uid(), secs)
  on conflict (session_id, section, detail) do update
    set seconds = least(t.seconds + excluded.seconds, 21600),
        last_at = now(),
        user_id = coalesce(t.user_id, excluded.user_id);
end;
$$;

revoke execute on function public.track_time(uuid, text, text, integer) from public;
grant execute on function public.track_time(uuid, text, text, integer) to anon, authenticated;

-- ---------- Leer (solo admin) ----------
create or replace function public.time_report(p_days integer default 30)
returns jsonb
language plpgsql
security definer
stable
set search_path = public
as $$
declare
  since timestamptz := now() - make_interval(days => greatest(1, least(coalesce(p_days, 30), 365)));
  result jsonb;
begin
  if not public.is_admin() then
    raise exception 'Solo administradores.' using errcode = '42501';
  end if;

  with rws as (
    select * from public.page_time where last_at >= since
  ),
  sess as (
    select session_id,
           max(user_id::text)::uuid as user_id,
           sum(seconds)::int as seconds,
           count(distinct section)::int as sections,
           (array_agg(section order by first_at))[1] as entry,
           (array_agg(section order by last_at desc))[1] as exit
    from rws group by session_id
  ),
  urows as (
    select user_id, section, sum(seconds)::int as seconds, max(last_at) as last_at,
           count(distinct session_id)::int as sessions
    from rws where user_id is not null group by user_id, section
  ),
  users as (
    select u.user_id,
           sum(u.seconds)::int as seconds,
           max(u.last_at) as last_at,
           (select count(distinct r.session_id)::int from rws r where r.user_id = u.user_id) as sessions,
           jsonb_object_agg(u.section, u.seconds) as sections
    from urows u group by u.user_id
  )
  select jsonb_build_object(
    'days', greatest(1, least(coalesce(p_days, 30), 365)),
    'sessions', (select count(*) from sess),
    'signed_sessions', (select count(*) from sess where user_id is not null),
    'seconds', coalesce((select sum(seconds) from sess), 0),
    'sections', coalesce((
      select jsonb_agg(x order by x.seconds desc) from (
        select section, sum(seconds)::int as seconds, count(distinct session_id)::int as sessions
        from rws group by section) x), '[]'::jsonb),
    'games', coalesce((
      select jsonb_agg(x order by x.seconds desc) from (
        select detail as game, sum(seconds)::int as seconds, count(distinct session_id)::int as sessions
        from rws where section = 'games' and detail <> '' group by detail) x), '[]'::jsonb),
    'entries', coalesce((
      select jsonb_agg(x order by x.sessions desc) from (
        select entry as section, count(*)::int as sessions,
               count(*) filter (where sections = 1 and seconds < 15)::int as bounced
        from sess group by entry) x), '[]'::jsonb),
    'exits', coalesce((
      select jsonb_agg(x order by x.sessions desc) from (
        select exit as section, count(*)::int as sessions
        from sess group by exit) x), '[]'::jsonb),
    'users', coalesce((
      select jsonb_agg(x order by x.seconds desc) from (
        select coalesce(p.email, '—') as email, us.seconds, us.sessions, us.last_at, us.sections
        from users us left join public.profiles p on p.id = us.user_id) x), '[]'::jsonb)
  ) into result;

  return result;
end;
$$;

revoke execute on function public.time_report(integer) from public, anon;
grant execute on function public.time_report(integer) to authenticated;

-- ---------- Limpieza opcional (borra datos de más de un año) ----------
-- delete from public.page_time where last_at < now() - interval '1 year';

-- ---------- Comprobar (ejecútalo aparte) ----------
-- select public.track_time(gen_random_uuid(), 'about', '', 5);
-- select * from public.page_time order by last_at desc limit 5;

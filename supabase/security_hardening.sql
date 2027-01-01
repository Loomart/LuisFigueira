-- ==========================================================
-- SECURITY HARDENING (auditoría 2026-12-20). Idempotente, NO destructivo.
-- Ejecútalo una vez en Supabase -> SQL Editor DESPUÉS de security_fix.sql,
-- players.sql y page_time.sql. Se puede repetir sin problema.
--   1. messages: la web solo escribe name, email, message y hp (no created_at,
--      read_at ni folder), así no se salta el límite anti-spam; correo con forma válida.
--   2. track_time(): tope global de filas nuevas por hora.
--   3. profiles: el correo del perfil debe ser el de la sesión (no se puede mentir).
--   4. handle_new_user(): search_path fijo.
--   5. submit_score(): una puntuación no puede subir más rápido de lo que se puede jugar.
-- ==========================================================

-- ---------- 1. messages ----------
revoke insert on public.messages from anon, authenticated;
grant insert (name, email, message, hp) on public.messages to anon, authenticated;

alter table public.messages drop constraint if exists messages_email_len;
alter table public.messages add constraint messages_email_len
  check (
    char_length(email) between 3 and 254
    and email ~ '^[^@[:space:],;?&<>"]+@[^@[:space:],;?&<>"]+\.[^@[:space:],;?&<>"]+$'
  ) not valid;

-- ---------- 2. track_time con tope global ----------
create index if not exists page_time_first_at_idx on public.page_time (first_at);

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

  -- Tope global: como mucho 20 000 filas nuevas por hora (si se pasa, se ignora en silencio).
  if not exists (
       select 1 from public.page_time
       where session_id = p_session and section = p_section and detail = det)
     and (select count(*) from public.page_time where first_at > now() - interval '1 hour') >= 20000 then
    return;
  end if;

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

-- ---------- 3. profiles: el correo es el de la sesión ----------
drop policy if exists "Usuarios pueden crear su perfil" on public.profiles;
create policy "Usuarios pueden crear su perfil"
on public.profiles for insert
with check (
  auth.uid() = id
  and role = 'user'
  and email is not distinct from (auth.jwt() ->> 'email')
);

-- ---------- 4. handle_new_user con search_path fijo ----------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, role)
  values (new.id, new.email, 'user');
  return new;
end;
$$;

-- ---------- 5. puntuaciones con ritmo máximo ----------
-- How fast a score may grow, per game: {first-time allowance, units per second}.
-- A score can never rise faster than a person could play, so sending 100000 straight away
-- is clamped. Keep in the same order of magnitude as the real games (honest players are never
-- blocked: a clamped score catches up as time passes and the next submission raises it).
create or replace function public.score_rate(p_game text)
returns numeric[]
language sql
immutable
set search_path = public
as $$
  select case p_game
    when 'tapTheFly' then array[4000, 40]
    when 'trafficJam' then array[8, 1.0 / 30]
    when 'screwJam' then array[20, 1.0 / 20]
    when 'sudoku' then array[20, 1.0 / 30]
    when 'maze' then array[18, 1.0 / 20]
    when 'lettersNumbers' then array[8, 1.0 / 20]
    when 'timesTables' then array[30, 1.0 / 5]
    when 'farm' then array[20, 1.0 / 60]
    else null
  end;
$$;

-- Saves a score, keeping the best one. Returns the player's best for that game.
-- The score is limited by score_limit() and by how much time has passed (score_rate()):
-- the first one is allowed an initial amount plus the time since the player was created;
-- later rises only what the time since the last rise allows.
create or replace function public.submit_score(p_game text, p_score integer)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  max_score integer := public.score_limit(p_game);
  rate numeric[] := public.score_rate(p_game);
  prev integer;
  ref timestamptz;
  allowed integer;
  wanted integer;
  best integer;
begin
  if auth.uid() is null then
    raise exception 'Necesitas iniciar sesión.' using errcode = '42501';
  end if;
  if not exists (select 1 from public.players where id = auth.uid()) then
    raise exception 'Primero crea un jugador.' using errcode = '42501';
  end if;
  if max_score is null or rate is null then
    raise exception 'Juego desconocido.' using errcode = '22023';
  end if;
  if p_score is null or p_score < 0 or p_score > max_score then
    raise exception 'Puntuación fuera de rango.' using errcode = '22023';
  end if;

  select s.score, s.updated_at into prev, ref
  from public.scores s where s.player_id = auth.uid() and s.game_id = p_game;

  if not found then
    select created_at into ref from public.players where id = auth.uid();
    allowed := floor(rate[1] + rate[2] * extract(epoch from now() - ref));
  else
    allowed := prev + floor(rate[2] * extract(epoch from now() - ref));
  end if;

  wanted := least(p_score, allowed, max_score);
  if wanted <= 0 then
    select score into best from public.scores where player_id = auth.uid() and game_id = p_game;
    return coalesce(best, 0);
  end if;

  insert into public.scores as s (player_id, game_id, score)
  values (auth.uid(), p_game, wanted)
  on conflict (player_id, game_id) do update
    set score = excluded.score, updated_at = now()
    where excluded.score > s.score;

  select score into best from public.scores where player_id = auth.uid() and game_id = p_game;
  return best;
end;
$$;

revoke execute on function public.submit_score(text, integer) from public, anon;
grant execute on function public.submit_score(text, integer) to authenticated;

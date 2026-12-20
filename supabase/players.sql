-- ==========================================================
-- PLAYERS + SCORES + RANKINGS (idempotent, NON-destructive).
-- Run once in Supabase -> SQL Editor AFTER security_fix.sql
-- (it uses public.is_admin()). Safe to re-run.
--
-- Privacy (children's site):
--   - A player has NO free text: the nickname is an adjective + an animal
--     + a number, all picked from fixed lists (src/data/playerNames.js).
--     No real names, photos, ages or birthdays are stored.
--   - The email of the grown-up who signs in stays in auth.users (and
--     profiles, admins only). Rankings never show it.
--   - Rankings are read through leaderboard(), which only returns
--     nickname parts and scores.
--   - delete_my_account() erases the account, the player and every score.
--
-- Keep the word lists, game ids and limits in sync with
-- src/data/playerNames.js and src/lib/scores.js.
-- ==========================================================

-- ---------- players ----------
create table if not exists public.players (
  id uuid primary key references auth.users (id) on delete cascade,
  adjective text not null,
  animal text not null,
  number smallint not null,
  parent_consent_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.players drop constraint if exists players_adjective_check;
alter table public.players add constraint players_adjective_check check (adjective in (
  'happy', 'brave', 'speedy', 'clever', 'sunny', 'lucky', 'mighty', 'sparkly',
  'cosmic', 'gentle', 'bouncy', 'curious', 'friendly', 'super', 'jolly', 'dreamy'
));

alter table public.players drop constraint if exists players_animal_check;
alter table public.players add constraint players_animal_check check (animal in (
  'penguin', 'fox', 'panda', 'owl', 'turtle', 'bunny', 'lion', 'koala',
  'dolphin', 'octopus', 'frog', 'tiger', 'unicorn', 'dino', 'bee', 'whale'
));

alter table public.players drop constraint if exists players_number_check;
alter table public.players add constraint players_number_check check (number between 1 and 99);

-- Two players never share the same nickname.
create unique index if not exists players_nickname_key on public.players (adjective, animal, number);

alter table public.players enable row level security;

drop policy if exists "Jugador ve su propio jugador" on public.players;
create policy "Jugador ve su propio jugador"
on public.players for select
using (auth.uid() = id);

drop policy if exists "Jugador crea su propio jugador" on public.players;
create policy "Jugador crea su propio jugador"
on public.players for insert
with check (auth.uid() = id);

drop policy if exists "Jugador cambia su propio nombre" on public.players;
create policy "Jugador cambia su propio nombre"
on public.players for update
using (auth.uid() = id)
with check (auth.uid() = id);

drop policy if exists "Jugador borra su propio jugador" on public.players;
create policy "Jugador borra su propio jugador"
on public.players for delete
using (auth.uid() = id);

-- Only the nickname may change after creation (not the consent date or the id).
create or replace function public.guard_player_update()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.id := old.id;
  new.parent_consent_at := old.parent_consent_at;
  new.created_at := old.created_at;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists guard_player_update on public.players;
create trigger guard_player_update
before update on public.players
for each row execute procedure public.guard_player_update();

grant select, insert, update, delete on public.players to authenticated;
revoke all on public.players from anon;

-- ---------- scores (best score per player and game) ----------
create table if not exists public.scores (
  player_id uuid not null references public.players (id) on delete cascade,
  game_id text not null,
  score integer not null check (score >= 0),
  updated_at timestamptz not null default now(),
  primary key (player_id, game_id)
);

create index if not exists scores_game_score_idx on public.scores (game_id, score desc, updated_at);

alter table public.scores enable row level security;

-- A player reads their own scores; everything else goes through the functions below.
drop policy if exists "Jugador ve sus puntuaciones" on public.scores;
create policy "Jugador ve sus puntuaciones"
on public.scores for select
using (auth.uid() = player_id);

grant select on public.scores to authenticated;
revoke insert, update, delete on public.scores from anon, authenticated;
revoke all on public.scores from anon;

-- Highest score each game accepts. Anything else is rejected.
-- tapTheFly = points; trafficJam / screwJam / sudoku / maze = levels solved.
create or replace function public.score_limit(p_game text)
returns integer
language sql
immutable
set search_path = public
as $$
  select case p_game
    when 'tapTheFly' then 100000
    when 'trafficJam' then 40
    when 'screwJam' then 124
    when 'sudoku' then 124
    when 'maze' then 108
    when 'lettersNumbers' then 8
    when 'timesTables' then 100
    when 'farm' then 200
    else null
  end;
$$;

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

-- Public ranking: only nickname parts and scores. Ties: whoever got there first ranks higher.
drop function if exists public.leaderboard(text, integer);
create or replace function public.leaderboard(p_game text, p_limit integer default 20)
returns table (rank bigint, adjective text, animal text, number smallint, score integer, is_me boolean)
language sql
security definer
stable
set search_path = public
as $$
  select
    rank() over (order by s.score desc) as rank,
    p.adjective, p.animal, p.number, s.score,
    coalesce(p.id = auth.uid(), false) as is_me
  from public.scores s
  join public.players p on p.id = s.player_id
  where s.game_id = p_game and s.score > 0
  order by s.score desc, s.updated_at asc
  limit least(greatest(coalesce(p_limit, 20), 1), 50);
$$;

revoke execute on function public.leaderboard(text, integer) from public;
grant execute on function public.leaderboard(text, integer) to anon, authenticated;

-- The caller's own place, to show it when they are outside the top list.
drop function if exists public.my_rank(text);
create or replace function public.my_rank(p_game text)
returns table (rank bigint, score integer)
language sql
security definer
stable
set search_path = public
as $$
  select
    1 + (select count(*) from public.scores o where o.game_id = p_game and o.score > s.score) as rank,
    s.score
  from public.scores s
  where s.player_id = auth.uid() and s.game_id = p_game and s.score > 0;
$$;

revoke execute on function public.my_rank(text) from public, anon;
grant execute on function public.my_rank(text) to authenticated;

-- Erases the caller's account: auth user, profile, player and scores.
-- Admin accounts are refused so the site can never lose its last admin this way.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Necesitas iniciar sesión.' using errcode = '42501';
  end if;
  if public.is_admin() then
    raise exception 'Una cuenta de administrador no se puede borrar desde aquí.' using errcode = '42501';
  end if;
  delete from public.profiles where id = auth.uid();
  delete from auth.users where id = auth.uid(); -- cascades to players and scores
end;
$$;

revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- ---------- Verify (run separately) ----------
-- select policyname, cmd from pg_policies where tablename in ('players', 'scores') order by tablename, cmd;
-- select * from public.leaderboard('tapTheFly', 10);

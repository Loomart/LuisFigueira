-- Progreso de los juegos por jugador (niveles superados, tablas acertadas, récord de Atrapa la mosca…).
-- Solo AÑADE una tabla: no toca ninguna tabla ni dato existente. Se puede ejecutar más de una vez.
-- Cada jugador tiene una fila con un JSON { clave de localStorage: texto JSON }; la web la lee al iniciar
-- sesión, la mezcla con lo que ya hay en el navegador y la vuelve a guardar al jugar.
-- Se borra sola al borrar la cuenta (delete_my_account borra auth.users).

create table if not exists public.game_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint game_progress_size check (octet_length(data::text) <= 200000)
);

alter table public.game_progress enable row level security;

drop policy if exists "Jugador ve su progreso" on public.game_progress;
create policy "Jugador ve su progreso"
on public.game_progress for select
using (auth.uid() = user_id);

drop policy if exists "Jugador crea su progreso" on public.game_progress;
create policy "Jugador crea su progreso"
on public.game_progress for insert
with check (auth.uid() = user_id);

drop policy if exists "Jugador cambia su progreso" on public.game_progress;
create policy "Jugador cambia su progreso"
on public.game_progress for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

revoke all on public.game_progress from anon;
revoke delete on public.game_progress from authenticated;
grant select, insert, update on public.game_progress to authenticated;

-- ---------- Verify (run separately) ----------
-- select policyname, cmd from pg_policies where tablename = 'game_progress' order by cmd;

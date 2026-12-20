-- Mascota Tamagotchi de cada cuenta (hambre, ánimo, edad, etc.).
-- Solo AÑADE una tabla: no toca ninguna tabla ni dato existente. Se puede ejecutar más de una vez.
-- Cada usuario con sesión iniciada tiene una fila con un JSON; la web la lee al abrir y la guarda al cuidarla.
-- Se borra sola al borrar la cuenta (delete_my_account borra auth.users).

create table if not exists public.tamagotchi (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint tamagotchi_size check (octet_length(data::text) <= 4000)
);

alter table public.tamagotchi enable row level security;

drop policy if exists "Usuario ve su mascota" on public.tamagotchi;
create policy "Usuario ve su mascota"
on public.tamagotchi for select
using (auth.uid() = user_id);

drop policy if exists "Usuario crea su mascota" on public.tamagotchi;
create policy "Usuario crea su mascota"
on public.tamagotchi for insert
with check (auth.uid() = user_id);

drop policy if exists "Usuario cambia su mascota" on public.tamagotchi;
create policy "Usuario cambia su mascota"
on public.tamagotchi for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

revoke all on public.tamagotchi from anon;
revoke delete on public.tamagotchi from authenticated;
grant select, insert, update on public.tamagotchi to authenticated;

-- ---------- Verify (run separately) ----------
-- select policyname, cmd from pg_policies where tablename = 'tamagotchi' order by cmd;

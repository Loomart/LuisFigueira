-- ==========================================================
-- SORTEO DE NAVIDAD (Sorteo del Niño) — idempotent, NON-destructive.
-- Run once in Supabase -> SQL Editor AFTER players.sql. Safe to re-run.
--
-- How it works:
--   - Each player gets ONE ticket of 5 digits the first time they open the
--     Christmas gift card while signed in (my_raffle()). No ticket is
--     handed out once the winning number has been set.
--   - The winning number is the first prize of the Sorteo del Niño
--     (6 January). The owner sets it by hand (see "Draw day" below).
--   - A ticket wins when its LAST 3 DIGITS equal the last 3 of the winning number.
--   - The tables have RLS on and no policies: nobody reads them directly;
--     a player only sees their own ticket through my_raffle().
--   - The ticket is erased with the player (on delete cascade).
-- ==========================================================

create table if not exists public.raffle_tickets (
  player_id  uuid primary key references public.players(id) on delete cascade,
  ticket     text not null check (ticket ~ '^[0-9]{5}$'),
  created_at timestamptz not null default now()
);

create table if not exists public.raffle_settings (
  id             boolean primary key default true check (id), -- a single row
  winning_number text check (winning_number is null or winning_number ~ '^[0-9]{5}$')
);
insert into public.raffle_settings (id) values (true) on conflict do nothing;

alter table public.raffle_tickets enable row level security;
alter table public.raffle_settings enable row level security;
revoke all on public.raffle_tickets from anon, authenticated;
revoke all on public.raffle_settings from anon, authenticated;

-- The caller's ticket and, once drawn, the result.
-- Returns {"ticket": "04821"|null, "winning_number": "xxxxx"|null, "won": bool}.
create or replace function public.my_raffle()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  win text;
  mine text;
begin
  if auth.uid() is null then
    raise exception 'Necesitas iniciar sesión.' using errcode = '42501';
  end if;
  if not exists (select 1 from public.players where id = auth.uid()) then
    raise exception 'Primero crea un jugador.' using errcode = '42501';
  end if;

  select winning_number into win from public.raffle_settings where id;
  select ticket into mine from public.raffle_tickets where player_id = auth.uid();

  if mine is null and win is null then
    insert into public.raffle_tickets (player_id, ticket)
    values (auth.uid(), lpad(floor(random() * 100000)::int::text, 5, '0'))
    on conflict (player_id) do nothing;
    select ticket into mine from public.raffle_tickets where player_id = auth.uid();
  end if;

  return jsonb_build_object(
    'ticket', mine,
    'winning_number', win,
    'won', mine is not null and win is not null and right(mine, 3) = right(win, 3)
  );
end;
$$;

revoke execute on function public.my_raffle() from public, anon;
grant execute on function public.my_raffle() to authenticated;

-- ---------- Draw day (6 January) — run by the owner, separately ----------
-- 1) Set the first prize of the Sorteo del Niño (5 digits):
--      update public.raffle_settings set winning_number = '12345' where id;
-- 2) See the winning tickets (the winner writes through the contact form
--    quoting their number; check it here):
--      select ticket, created_at from public.raffle_tickets
--      where right(ticket, 3) = right((select winning_number from public.raffle_settings where id), 3);
-- To restart the raffle: update public.raffle_settings set winning_number = null where id;

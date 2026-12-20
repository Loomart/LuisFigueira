-- ==========================================================
-- SORTEO DE NAVIDAD — panel de administración (idempotente, NO destructivo).
-- Ejecútalo una vez en Supabase -> SQL Editor DESPUÉS de raffle.sql. Se puede repetir.
--
-- Da al panel privado (pestaña «Sorteo») dos funciones solo para administradores:
--   - raffle_admin_report(): todos los boletos con el correo y el jugador de cada uno,
--     el primer premio puesto y quién gana.
--   - raffle_admin_set_winning(número): pone (o quita, con null) el primer premio.
-- Las tablas siguen sin políticas: nadie las lee directamente.
-- ==========================================================

create or replace function public.raffle_admin_report()
returns jsonb
language plpgsql
security definer
stable
set search_path = public
as $$
declare
  win text;
  result jsonb;
begin
  if not public.is_admin() then
    raise exception 'Solo administradores.' using errcode = '42501';
  end if;

  select winning_number into win from public.raffle_settings where id;

  select jsonb_build_object(
    'winning_number', win,
    'total', count(*),
    'tickets', coalesce(jsonb_agg(jsonb_build_object(
      'ticket', t.ticket,
      'email', u.email,
      'nickname', p.adjective || ' ' || p.animal || ' ' || p.number,
      'created_at', t.created_at,
      'won', win is not null and right(t.ticket, 3) = right(win, 3)
    ) order by t.ticket), '[]'::jsonb)
  ) into result
  from public.raffle_tickets t
  join auth.users u on u.id = t.player_id
  join public.players p on p.id = t.player_id;

  return result;
end;
$$;

create or replace function public.raffle_admin_set_winning(p_number text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Solo administradores.' using errcode = '42501';
  end if;
  if p_number is not null and p_number !~ '^[0-9]{5}$' then
    raise exception 'Deben ser 5 cifras.' using errcode = '22023';
  end if;
  update public.raffle_settings set winning_number = p_number where id;
end;
$$;

revoke execute on function public.raffle_admin_report() from public, anon;
grant execute on function public.raffle_admin_report() to authenticated;
revoke execute on function public.raffle_admin_set_winning(text) from public, anon;
grant execute on function public.raffle_admin_set_winning(text) to authenticated;

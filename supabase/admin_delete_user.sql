-- ==========================================================
-- BORRAR USUARIOS desde el panel admin (idempotente, no toca datos existentes).
-- Ejecútalo una vez en Supabase -> SQL Editor. Se puede repetir.
--
-- admin_delete_user(id): solo administradores. Borra la cuenta (auth.users) y su
-- perfil; el resto (jugador, puntuaciones, progreso, mascota, boleto, avisos...)
-- se borra en cascada. Rechaza borrarte a ti mismo y borrar a otro administrador.
-- ==========================================================

create or replace function public.admin_delete_user(p_user uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Solo administradores.' using errcode = '42501';
  end if;
  if p_user is null or p_user = auth.uid() then
    raise exception 'No puedes borrar tu propia cuenta desde aquí.' using errcode = '42501';
  end if;
  if exists (select 1 from public.profiles where id = p_user and role = 'admin') then
    raise exception 'Primero quita el rol de administrador a esa cuenta.' using errcode = '42501';
  end if;
  delete from public.profiles where id = p_user;
  delete from auth.users where id = p_user;
end;
$$;

revoke execute on function public.admin_delete_user(uuid) from public, anon;
grant execute on function public.admin_delete_user(uuid) to authenticated;

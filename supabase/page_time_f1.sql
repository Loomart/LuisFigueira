-- Añade la sección «Fórmula 1» (/formula1, 'f1') a las visitas del panel.
-- Incluye lo de page_time_ai.sql, page_time_music.sql, page_time_agriculture.sql, page_time_fuel.sql y page_time_building.sql.
-- Solo reemplaza track_time() (la misma de security_hardening.sql, con su tope global). Se puede repetir.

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

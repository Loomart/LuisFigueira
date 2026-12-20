-- Bandeja de mensajes del panel admin: leído/no leído y carpetas.
-- Idempotente: se puede ejecutar varias veces. Ejecutar DESPUÉS de security_fix.sql.

alter table public.messages add column if not exists read_at timestamptz;
alter table public.messages add column if not exists folder text not null default 'inbox';

alter table public.messages drop constraint if exists messages_folder_valid;
alter table public.messages add constraint messages_folder_valid
  check (folder in ('inbox', 'raffle', 'archived'));

-- Los mensajes que ya existían se consideran leídos (solo lo nuevo sale como no leído).
update public.messages set read_at = created_at where read_at is null and created_at < now();

-- Mensajes del sorteo -> carpeta Sorteo (los que ya existen y los nuevos).
create or replace function public.messages_auto_folder()
returns trigger language plpgsql as $$
begin
  if new.folder = 'inbox' and new.message ~* '(sorteo|sorteio|raffle|tirage|boleto|bilhete|billet)' then
    new.folder := 'raffle';
  end if;
  return new;
end $$;

drop trigger if exists messages_auto_folder on public.messages;
create trigger messages_auto_folder
before insert on public.messages
for each row execute function public.messages_auto_folder();

update public.messages set folder = 'raffle'
where folder = 'inbox' and message ~* '(sorteo|sorteio|raffle|tirage|boleto|bilhete|billet)';

-- El personal solo puede cambiar read_at y folder (nunca el texto del mensaje).
revoke update on public.messages from anon, authenticated;
grant update (read_at, folder) on public.messages to authenticated;

drop policy if exists "Staff puede actualizar mensajes" on public.messages;
create policy "Staff puede actualizar mensajes"
on public.messages for update
using (public.has_permission('view_messages'))
with check (public.has_permission('view_messages'));

begin;
-- Quem agenda só cancela sozinho até 2 horas antes. Depois disso fala com a barbearia (o barbeiro
-- continua podendo cancelar a qualquer momento antes do início, por agenda_owner_cancel).
create or replace function public.agenda_cancel(p_token uuid)
returns boolean language sql security definer set search_path = '' as $$
  with changed as (update public.agenda_bookings set cancelled_at = now()
    where token_hash = sha256(uuid_send(p_token)) and cancelled_at is null
      and starts_at > now() + interval '2 hours' returning 1)
  select exists(select from changed)
$$;
commit;

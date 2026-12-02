begin;
set local search_path = pg_catalog, public, extensions;

-- Resultado do atendimento, observações e valor congelado no momento da reserva.
-- Cliente sem WhatsApp (encaixe no balcão) é permitido quando o dono cria o horário.
alter table public.agenda_bookings
  add column price numeric(8,2) check (price is null or price between 0 and 99999),
  add column completed_at timestamptz,
  add column no_show_at timestamptz,
  add column notes text check (notes is null or length(notes) <= 500),
  add constraint agenda_one_outcome check (completed_at is null or no_show_at is null);
alter table public.agenda_bookings alter column phone drop not null;
grant select (price, completed_at, no_show_at, notes) on public.agenda_bookings to authenticated;

-- Reserva pública agora congela o preço do serviço (mesma assinatura e permissões).
create or replace function public.agenda_book(p_slug text, p_service uuid, p_start timestamptz,
  p_name text, p_phone text, p_token uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  svc public.agenda_services;
  prior public.agenda_bookings;
  local_day date;
  digest bytea := sha256(uuid_send(p_token));
begin
  if p_token is null or substr(p_token::text, 15, 1) <> '4' or
     p_name is null or length(trim(p_name)) not between 2 and 80 or p_name ~ '[[:cntrl:]]' or
     p_phone is null or p_phone !~ '^55[1-9][0-9]{9,10}$' or p_start is null or not isfinite(p_start) then
    raise exception 'invalid_input';
  end if;
  select s.* into svc from public.agenda_services s join public.barbershops b on b.id = s.shop_id
    where s.id = p_service and b.slug = p_slug for share of s;
  if not found then raise exception 'unavailable'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_token::text, 0));
  select * into prior from public.agenda_bookings where token_hash = digest;
  if found then
    if prior.shop_id = svc.shop_id and prior.service_id = p_service and prior.starts_at = p_start
      and prior.customer_name = trim(p_name) and prior.phone = p_phone and prior.cancelled_at is null then return; end if;
    raise exception 'unavailable';
  end if;
  local_day := (p_start at time zone 'America/Sao_Paulo')::date;
  perform 1 from public.agenda_hours where shop_id = svc.shop_id and weekday = extract(dow from local_day) for share;
  if not found or not exists (select 1 from public.agenda_slots(p_slug, p_service, local_day) t where t.starts_at = p_start)
    then raise exception 'unavailable'; end if;
  insert into public.agenda_bookings
    (shop_id, service_id, service_name, starts_at, ends_at, customer_name, phone, token_hash, price)
  values (svc.shop_id, p_service, svc.name, p_start, p_start + make_interval(mins => svc.minutes),
          trim(p_name), p_phone, digest, svc.price);
exception when exclusion_violation then raise exception 'unavailable';
end $$;

-- O dono marca qualquer horário, mesmo fora do expediente (como numa agenda de calendário).
-- A trava contra dois clientes no mesmo horário continua sendo a constraint de exclusão.
create function public.agenda_owner_book(p_service uuid, p_start timestamptz, p_name text,
  p_phone text default null, p_notes text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare svc public.agenda_services; v_id uuid;
begin
  if auth.uid() is null then raise exception 'unauthorized'; end if;
  if p_start is null or not isfinite(p_start) or p_name is null or length(trim(p_name)) not between 2 and 80
     or p_name ~ '[[:cntrl:]]' or (p_phone is not null and p_phone !~ '^55[1-9][0-9]{9,10}$')
     or length(coalesce(p_notes, '')) > 500 then raise exception 'invalid_input'; end if;
  select s.* into svc from public.agenda_services s join public.barbershops b on b.id = s.shop_id
    where s.id = p_service and b.owner_id = auth.uid() and s.active;
  if not found then raise exception 'unavailable'; end if;
  insert into public.agenda_bookings
    (shop_id, service_id, service_name, starts_at, ends_at, customer_name, phone, token_hash, price, notes)
  values (svc.shop_id, svc.id, svc.name, p_start, p_start + make_interval(mins => svc.minutes),
          trim(p_name), p_phone, sha256(uuid_send(gen_random_uuid())), svc.price,
          nullif(trim(coalesce(p_notes, '')), ''))
  returning id into v_id;
  return v_id;
exception when exclusion_violation then raise exception 'unavailable';
end $$;

-- Remarcar / trocar serviço / corrigir nome e observação. Mantém a duração original
-- quando o serviço não muda; trocar de serviço usa a duração e o preço do novo.
create function public.agenda_owner_update(p_id uuid, p_start timestamptz, p_service uuid,
  p_name text, p_notes text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare bk public.agenda_bookings; svc public.agenda_services;
begin
  if auth.uid() is null then raise exception 'unauthorized'; end if;
  if p_start is null or not isfinite(p_start) or p_name is null or length(trim(p_name)) not between 2 and 80
     or p_name ~ '[[:cntrl:]]' or length(coalesce(p_notes, '')) > 500 then raise exception 'invalid_input'; end if;
  select a.* into bk from public.agenda_bookings a join public.barbershops b on b.id = a.shop_id
    where a.id = p_id and b.owner_id = auth.uid() and a.cancelled_at is null for update of a;
  if not found then return false; end if;
  if p_service is distinct from bk.service_id then
    select s.* into svc from public.agenda_services s
      where s.id = p_service and s.shop_id = bk.shop_id and s.active;
    if not found then raise exception 'unavailable'; end if;
    update public.agenda_bookings set service_id = svc.id, service_name = svc.name, price = svc.price,
      starts_at = p_start, ends_at = p_start + make_interval(mins => svc.minutes),
      customer_name = trim(p_name), notes = nullif(trim(coalesce(p_notes, '')), '') where id = p_id;
  else
    update public.agenda_bookings set starts_at = p_start, ends_at = p_start + (bk.ends_at - bk.starts_at),
      customer_name = trim(p_name), notes = nullif(trim(coalesce(p_notes, '')), '') where id = p_id;
  end if;
  return true;
exception when exclusion_violation then raise exception 'unavailable';
end $$;

-- 'completed' e 'no_show' só depois do horário de início; 'open' desfaz.
create function public.agenda_owner_set_status(p_id uuid, p_status text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_ok boolean;
begin
  if p_status is null or p_status not in ('completed', 'no_show', 'open') then raise exception 'invalid_input'; end if;
  with changed as (
    update public.agenda_bookings a set
      completed_at = case when p_status = 'completed' then now() end,
      no_show_at = case when p_status = 'no_show' then now() end
    from public.barbershops b
    where b.id = a.shop_id and b.owner_id = auth.uid() and a.id = p_id and a.cancelled_at is null
      and (p_status = 'open' or a.starts_at <= now())
    returning 1)
  select exists(select from changed) into v_ok;
  return v_ok;
end $$;

revoke all on function public.agenda_owner_book(uuid, timestamptz, text, text, text),
  public.agenda_owner_update(uuid, timestamptz, uuid, text, text),
  public.agenda_owner_set_status(uuid, text) from public, anon, authenticated;
grant execute on function public.agenda_owner_book(uuid, timestamptz, text, text, text),
  public.agenda_owner_update(uuid, timestamptz, uuid, text, text),
  public.agenda_owner_set_status(uuid, text) to authenticated;
commit;

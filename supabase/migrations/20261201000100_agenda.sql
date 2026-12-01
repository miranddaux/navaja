begin;
create extension if not exists btree_gist with schema extensions;
set local search_path = pg_catalog, public, extensions;

-- A base de autenticação e barbearias já existe no piloto.
do $$ begin
  if not (select relrowsecurity from pg_class where oid = 'public.barbershops'::regclass) then
    raise exception 'Habilite e revise RLS de barbershops antes da agenda';
  end if;
end $$;

create table public.agenda_services (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.barbershops(id),
  name text not null check (name = trim(name) and length(name) between 2 and 80),
  minutes integer not null check (minutes between 5 and 480),
  active boolean not null default true,
  unique (id, shop_id)
);
create table public.agenda_hours (
  shop_id uuid not null references public.barbershops(id),
  weekday integer not null check (weekday between 0 and 6),
  opens time not null,
  closes time not null,
  primary key (shop_id, weekday),
  check (opens < closes and extract(second from opens) = 0 and extract(second from closes) = 0)
);
create table public.agenda_bookings (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.barbershops(id),
  service_id uuid not null,
  service_name text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  customer_name text not null check (length(trim(customer_name)) between 2 and 80),
  phone text not null check (phone ~ '^55[1-9][0-9]{9,10}$'),
  token_hash bytea not null unique,
  cancelled_at timestamptz,
  foreign key (service_id, shop_id) references public.agenda_services(id, shop_id),
  check (starts_at < ends_at),
  exclude using gist (shop_id with =, tstzrange(starts_at, ends_at, '[)') with &&)
    where (cancelled_at is null)
);
create index agenda_day on public.agenda_bookings (shop_id, starts_at);
create index agenda_catalog on public.agenda_services (shop_id, active);

alter table public.agenda_services enable row level security;
alter table public.agenda_hours enable row level security;
alter table public.agenda_bookings enable row level security;
revoke all on public.agenda_services, public.agenda_hours, public.agenda_bookings from public, anon, authenticated;
grant select, insert (shop_id, name, minutes, active), update (name, minutes, active)
  on public.agenda_services to authenticated;
grant select, insert (shop_id, weekday, opens, closes), update (opens, closes), delete
  on public.agenda_hours to authenticated;
grant select (id, shop_id, service_id, service_name, starts_at, ends_at, customer_name, phone, cancelled_at)
  on public.agenda_bookings to authenticated;
create policy own_services on public.agenda_services to authenticated
  using (shop_id in (select id from public.barbershops where owner_id = (select auth.uid())))
  with check (shop_id in (select id from public.barbershops where owner_id = (select auth.uid())));
create policy own_hours on public.agenda_hours to authenticated
  using (shop_id in (select id from public.barbershops where owner_id = (select auth.uid())))
  with check (shop_id in (select id from public.barbershops where owner_id = (select auth.uid())));
create policy own_bookings on public.agenda_bookings for select to authenticated
  using (shop_id in (select id from public.barbershops where owner_id = (select auth.uid())));

-- Invoker: a política RLS da tabela verifica a barbearia em INSERT e UPDATE.
create function public.agenda_set_hours(p_shop uuid, p_weekday int, p_opens time, p_closes time)
returns void language sql security invoker set search_path = '' as $$
  insert into public.agenda_hours(shop_id, weekday, opens, closes)
  values (p_shop, p_weekday, p_opens, p_closes)
  on conflict (shop_id, weekday) do update set opens = excluded.opens, closes = excluded.closes
$$;
revoke all on function public.agenda_set_hours(uuid,int,time,time) from public, anon, authenticated;
grant execute on function public.agenda_set_hours(uuid,int,time,time) to authenticated;

create function public.agenda_catalog(p_slug text)
returns table (shop_name text, whatsapp text, services jsonb)
language sql stable security definer set search_path = '' as $$
  select b.name::text, b.whatsapp::text,
    coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name, 'minutes', s.minutes)
                               order by s.name, s.id)
              from public.agenda_services s where s.shop_id = b.id and s.active), '[]'::jsonb)
  from public.barbershops b where b.slug = p_slug
$$;

create function public.agenda_slots(p_slug text, p_service uuid, p_day date)
returns table (starts_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select slot from public.barbershops b
  join public.agenda_services s on s.shop_id = b.id and s.id = p_service and s.active
  join public.agenda_hours h on h.shop_id = b.id and h.weekday = extract(dow from p_day)
  cross join lateral generate_series(
    (p_day + h.opens) at time zone 'America/Sao_Paulo',
    ((p_day + h.closes) at time zone 'America/Sao_Paulo') - make_interval(mins => s.minutes),
    interval '15 minutes') slot
  where b.slug = p_slug and slot > now()
    and p_day between (now() at time zone 'America/Sao_Paulo')::date
                  and (now() at time zone 'America/Sao_Paulo')::date + 60
    and not exists (select 1 from public.agenda_bookings a
                    where a.shop_id = b.id and a.cancelled_at is null
                    and tstzrange(a.starts_at, a.ends_at, '[)') &&
                        tstzrange(slot, slot + make_interval(mins => s.minutes), '[)'))
  order by slot
$$;

-- p_token é uma chave aleatória v4 do navegador, reutilizada ao repetir o POST.
-- O hash fica privado. Mensagens públicas nunca incluem o registro conflitante.
create function public.agenda_book(p_slug text, p_service uuid, p_start timestamptz,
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
  -- Serializa tentativas com a mesma chave, inclusive após resposta perdida.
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
    (shop_id, service_id, service_name, starts_at, ends_at, customer_name, phone, token_hash)
  values (svc.shop_id, p_service, svc.name, p_start, p_start + make_interval(mins => svc.minutes),
          trim(p_name), p_phone, digest);
exception when exclusion_violation then raise exception 'unavailable';
end $$;

create function public.agenda_receipt(p_token uuid)
returns table (shop_name text, whatsapp text, service_name text, starts_at timestamptz, cancelled boolean)
language sql stable security definer set search_path = '' as $$
  select b.name::text, b.whatsapp::text, a.service_name, a.starts_at, a.cancelled_at is not null
  from public.agenda_bookings a join public.barbershops b on b.id = a.shop_id
  where a.token_hash = sha256(uuid_send(p_token))
$$;

create function public.agenda_cancel(p_token uuid)
returns boolean language sql security definer set search_path = '' as $$
  with changed as (update public.agenda_bookings set cancelled_at = now()
    where token_hash = sha256(uuid_send(p_token)) and cancelled_at is null and starts_at > now() returning 1)
  select exists(select from changed)
$$;
create function public.agenda_owner_cancel(p_id uuid)
returns boolean language sql security definer set search_path = '' as $$
  with changed as (update public.agenda_bookings a set cancelled_at = now()
    from public.barbershops b where b.id = a.shop_id and b.owner_id = auth.uid()
    and a.id = p_id and a.cancelled_at is null and a.starts_at > now() returning 1)
  select exists(select from changed)
$$;
revoke all on function public.agenda_owner_cancel(uuid) from public, anon, authenticated;
grant execute on function public.agenda_owner_cancel(uuid) to authenticated;
revoke all on function public.agenda_catalog(text), public.agenda_slots(text,uuid,date),
  public.agenda_book(text,uuid,timestamptz,text,text,uuid), public.agenda_receipt(uuid), public.agenda_cancel(uuid)
  from public, anon, authenticated;
grant execute on function public.agenda_catalog(text), public.agenda_slots(text,uuid,date),
  public.agenda_book(text,uuid,timestamptz,text,text,uuid), public.agenda_receipt(uuid), public.agenda_cancel(uuid)
  to anon, authenticated;
commit;

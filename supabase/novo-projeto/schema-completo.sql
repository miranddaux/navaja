-- GERADO por scripts/montar-novo-projeto.mjs. Não edite: mude os arquivos de origem e rode o script.

-- ===== supabase/novo-projeto/00-base.sql =====
-- BASE da prova virtual (créditos, gerações, QR, preços) + barbearias.
-- Foto do banco "navaja" em 02/12/2026, antes desta base existir no Git. Roda ANTES das migrations da agenda
-- (20261201000100 em diante), que criam as tabelas agenda_* e dependem de barbershops.
-- Permissões ficam no 90-permissoes.sql (tudo fechado por padrão, aberto só o que o app usa).
create schema if not exists extensions;

create table public.app_settings (
  key text not null,
  value integer not null,
  constraint app_settings_pkey primary key (key)
);

create table public.barbershops (
  id uuid not null default gen_random_uuid(),
  owner_id uuid not null,
  name text not null,
  slug text not null,
  logo_url text,
  nevou_price numeric(8,2),
  created_at timestamp with time zone not null default now(),
  whatsapp text,
  constraint barbershops_pkey primary key (id),
  constraint barbershops_owner_id_key unique (owner_id),
  constraint barbershops_slug_key unique (slug),
  constraint barbershops_name_check check (((char_length(name) >= 2) and (char_length(name) <= 80))),
  constraint barbershops_nevou_price_check check ((nevou_price >= (0)::numeric)),
  constraint barbershops_slug_check check ((slug ~ '^[a-z0-9-]{3,40}$'::text)),
  constraint barbershops_whatsapp_check check (((whatsapp is null) or (whatsapp ~ '^[0-9]{10,13}$'::text))),
  constraint barbershops_owner_id_fkey foreign key (owner_id) references auth.users(id) on delete cascade
);

create table public.credit_wallets (
  barbershop_id uuid not null,
  balance integer not null default 15,
  quota integer not null default 15,
  updated_at timestamp with time zone not null default now(),
  constraint credit_wallets_pkey primary key (barbershop_id),
  constraint credit_wallets_balance_check check ((balance >= 0)),
  constraint credit_wallets_barbershop_id_fkey foreign key (barbershop_id) references public.barbershops(id) on delete cascade
);

create table public.generations (
  id uuid not null default gen_random_uuid(),
  barbershop_id uuid not null,
  style_id text not null,
  input_hash text,
  source text not null default 'barbeiro'::text,
  whatsapp text,
  status text not null default 'pending'::text,
  result_path text,
  saved boolean not null default false,
  created_at timestamp with time zone not null default now(),
  expires_at timestamp with time zone not null default (now() + '30 days'::interval),
  nome text,
  quer boolean not null default false,
  consentimento_at timestamp with time zone,
  constraint generations_pkey primary key (id),
  constraint generations_source_check check ((source = any (array['barbeiro'::text, 'qr'::text]))),
  constraint generations_status_check check ((status = any (array['pending'::text, 'done'::text, 'failed'::text]))),
  constraint generations_barbershop_id_fkey foreign key (barbershop_id) references public.barbershops(id) on delete cascade
);
create index generations_barbershop_id_created_at_idx on public.generations using btree (barbershop_id, created_at desc);
create index generations_input_hash_idx on public.generations using btree (input_hash);

create table public.interessados (
  id uuid not null default gen_random_uuid(),
  barbershop_id uuid not null,
  nome text not null,
  whatsapp text not null,
  formato text not null,
  style_id text not null,
  quer boolean not null default false,
  consentimento_at timestamp with time zone not null default now(),
  created_at timestamp with time zone not null default now(),
  constraint interessados_pkey primary key (id),
  constraint interessados_barbershop_id_whatsapp_key unique (barbershop_id, whatsapp),
  constraint interessados_formato_check check ((formato = any (array['oval'::text, 'quadrado'::text, 'redondo'::text, 'triangular'::text, 'diamante'::text, 'coracao'::text]))),
  constraint interessados_barbershop_id_fkey foreign key (barbershop_id) references public.barbershops(id) on delete cascade
);
create index interessados_barbershop_id_created_at_idx on public.interessados using btree (barbershop_id, created_at desc);

create table public.platform_admins (
  user_id uuid not null,
  constraint platform_admins_pkey primary key (user_id),
  constraint platform_admins_user_id_fkey foreign key (user_id) references auth.users(id) on delete cascade
);

create table public.precos_estilos (
  barbershop_id uuid not null,
  style_id text not null,
  preco numeric(8,2) not null,
  updated_at timestamp with time zone not null default now(),
  constraint precos_estilos_pkey primary key (barbershop_id, style_id),
  constraint precos_estilos_preco_check check (((preco > (0)::numeric) and (preco <= (5000)::numeric))),
  constraint precos_estilos_barbershop_id_fkey foreign key (barbershop_id) references public.barbershops(id) on delete cascade
);

alter table public.app_settings enable row level security;
alter table public.barbershops enable row level security;
alter table public.credit_wallets enable row level security;
alter table public.generations enable row level security;
alter table public.interessados enable row level security;
alter table public.platform_admins enable row level security;
alter table public.precos_estilos enable row level security;

create policy "dono cria a propria barbearia" on public.barbershops as permissive for insert to authenticated
  with check ((owner_id = (select auth.uid())));
create policy "dono edita a propria barbearia" on public.barbershops as permissive for update to authenticated
  using ((owner_id = (select auth.uid()))) with check ((owner_id = (select auth.uid())));
create policy "dono ve a propria barbearia" on public.barbershops as permissive for select to authenticated
  using ((owner_id = (select auth.uid())));
create policy "dono ve as proprias geracoes" on public.generations as permissive for select to authenticated
  using ((exists (select 1 from public.barbershops b where ((b.id = generations.barbershop_id) and (b.owner_id = (select auth.uid()))))));
create policy "dono ve o proprio saldo" on public.credit_wallets as permissive for select to authenticated
  using ((exists (select 1 from public.barbershops b where ((b.id = credit_wallets.barbershop_id) and (b.owner_id = (select auth.uid()))))));
create policy "dono ve os proprios interessados" on public.interessados as permissive for select to authenticated
  using ((exists (select 1 from public.barbershops b where ((b.id = interessados.barbershop_id) and (b.owner_id = (select auth.uid()))))));
create policy "dono ve os proprios precos" on public.precos_estilos as permissive for select to authenticated
  using ((exists (select 1 from public.barbershops b where ((b.id = precos_estilos.barbershop_id) and (b.owner_id = (select auth.uid()))))));
create policy "dono cria os proprios precos" on public.precos_estilos as permissive for insert to authenticated
  with check ((exists (select 1 from public.barbershops b where ((b.id = precos_estilos.barbershop_id) and (b.owner_id = (select auth.uid()))))));
create policy "dono edita os proprios precos" on public.precos_estilos as permissive for update to authenticated
  using ((exists (select 1 from public.barbershops b where ((b.id = precos_estilos.barbershop_id) and (b.owner_id = (select auth.uid()))))))
  with check ((exists (select 1 from public.barbershops b where ((b.id = precos_estilos.barbershop_id) and (b.owner_id = (select auth.uid()))))));
create policy "dono apaga os proprios precos" on public.precos_estilos as permissive for delete to authenticated
  using ((exists (select 1 from public.barbershops b where ((b.id = precos_estilos.barbershop_id) and (b.owner_id = (select auth.uid()))))));

-- Funções (iniciar_geracao e iniciar_geracao_qr vêm na migration 20261201000300).
create or replace function public.criar_carteira()
returns trigger language plpgsql security definer set search_path to '' as $function$
begin
  insert into public.credit_wallets(barbershop_id) values (new.id);
  return new;
end $function$;

create trigger barbershop_carteira after insert on public.barbershops
  for each row execute function public.criar_carteira();

create or replace function public.eh_dono()
returns boolean language sql stable security definer set search_path to '' as $function$
  select exists (select 1 from public.platform_admins where user_id = (select auth.uid()));
$function$;

create or replace function public.barbearia_publica(p_slug text)
returns table(name text, logo_url text, whatsapp text, precos jsonb)
language sql stable security definer set search_path to '' as $function$
  select b.name, b.logo_url, b.whatsapp,
    coalesce((select jsonb_object_agg(p.style_id, p.preco) from public.precos_estilos p where p.barbershop_id = b.id), '{}'::jsonb)
  from public.barbershops b where b.slug = p_slug;
$function$;

create or replace function public.liberar_pendentes()
returns integer language plpgsql security definer set search_path to '' as $function$
declare v_total int := 0;
begin
  with p as (
    update public.generations set status = 'failed', whatsapp = null
    where status = 'pending' and created_at < now() - interval '2 minutes'
    returning barbershop_id
  ), c as (select barbershop_id, count(*)::int as n from p group by barbershop_id),
  u as (
    update public.credit_wallets w set balance = w.balance + c.n, updated_at = now()
    from c where w.barbershop_id = c.barbershop_id returning c.n
  )
  select coalesce(sum(n), 0) into v_total from u;
  return v_total;
end $function$;

create or replace function public.concluir_geracao(p_id uuid, p_ok boolean, p_path text default null::text)
returns void language plpgsql security definer set search_path to '' as $function$
declare v_shop uuid;
begin
  select g.barbershop_id into v_shop from public.generations g
    join public.barbershops b on b.id = g.barbershop_id
    where g.id = p_id and g.status = 'pending' and b.owner_id = (select auth.uid()) for update of g;
  if v_shop is null then raise exception 'geracao_invalida'; end if;
  if p_ok then
    update public.generations set status = 'done', result_path = p_path where id = p_id;
  else
    update public.generations set status = 'failed' where id = p_id;
    update public.credit_wallets set balance = balance + 1, updated_at = now() where barbershop_id = v_shop;
  end if;
end $function$;

create or replace function public.concluir_geracao_qr(p_id uuid, p_ok boolean)
returns void language plpgsql security definer set search_path to '' as $function$
declare v_shop uuid;
begin
  select barbershop_id into v_shop from public.generations
    where id = p_id and source = 'qr' and status = 'pending' for update;
  if v_shop is null then raise exception 'geracao_invalida'; end if;
  if p_ok then
    update public.generations set status = 'done' where id = p_id;
  else
    update public.generations set status = 'failed', whatsapp = null where id = p_id;
    update public.credit_wallets set balance = balance + 1, updated_at = now() where barbershop_id = v_shop;
  end if;
end $function$;

create or replace function public.marcar_interesse(p_id uuid)
returns void language plpgsql security definer set search_path to '' as $function$
begin
  update public.generations set quer = true where id = p_id and source = 'qr' and status = 'done';
  update public.interessados set quer = true where id = p_id;
end $function$;

create or replace function public.registrar_interessado(p_slug text, p_nome text, p_whatsapp text, p_formato text, p_style text, p_consent boolean)
returns uuid language plpgsql security definer set search_path to '' as $function$
declare v_shop uuid; v_id uuid; v_wpp text; v_hoje int;
  v_dia timestamptz := date_trunc('day', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo';
begin
  if not p_consent then raise exception 'sem_consentimento'; end if;
  v_wpp := regexp_replace(coalesce(p_whatsapp,''), '\D', '', 'g');
  if char_length(v_wpp) not between 10 and 13 then raise exception 'whatsapp_invalido'; end if;
  if char_length(btrim(coalesce(p_nome,''))) < 2 then raise exception 'nome_invalido'; end if;
  select id into v_shop from public.barbershops where slug = p_slug;
  if v_shop is null then raise exception 'barbearia_nao_encontrada'; end if;
  select count(*) into v_hoje from public.interessados where barbershop_id = v_shop and created_at >= v_dia;
  if v_hoje >= 50 then raise exception 'limite_barbearia'; end if;
  insert into public.interessados(barbershop_id, nome, whatsapp, formato, style_id)
    values (v_shop, btrim(p_nome), v_wpp, p_formato, p_style)
  on conflict (barbershop_id, whatsapp) do update set nome = excluded.nome, formato = excluded.formato, style_id = excluded.style_id
  returning id into v_id;
  return v_id;
end $function$;

create or replace function public.painel_dono()
returns jsonb language plpgsql stable security definer set search_path to '' as $function$
declare
  v_dia timestamptz := date_trunc('day', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo';
  v_mes timestamptz := date_trunc('month', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo';
  v_custo int; v_cap int; v jsonb;
begin
  if not public.eh_dono() then raise exception 'sem_permissao'; end if;
  select value into v_custo from public.app_settings where key = 'custo_geracao_centavos';
  select value into v_cap from public.app_settings where key = 'daily_global_cap';
  select jsonb_build_object(
    'teto', coalesce(v_cap, 0),
    'custo_centavos', coalesce(v_custo, 0),
    'hoje', (select count(*) from public.generations where status <> 'failed' and created_at >= v_dia),
    'mes', (select count(*) from public.generations where status <> 'failed' and created_at >= v_mes),
    'falhas_mes', (select count(*) from public.generations where status = 'failed' and created_at >= v_mes),
    'barbearias', coalesce((
      select jsonb_agg(x order by x->>'criada' desc) from (
        select jsonb_build_object(
          'id', b.id, 'nome', b.name, 'slug', b.slug, 'email', u.email, 'criada', b.created_at,
          'saldo', w.balance, 'cota', w.quota,
          'sims_mes', (select count(*) from public.generations g where g.barbershop_id = b.id and g.status <> 'failed' and g.created_at >= v_mes),
          'quer_mes', (select count(*) from public.generations g where g.barbershop_id = b.id and g.quer and g.created_at >= v_mes)
        ) as x
        from public.barbershops b
        join auth.users u on u.id = b.owner_id
        left join public.credit_wallets w on w.barbershop_id = b.id
      ) t), '[]'::jsonb)
  ) into v;
  return v;
end $function$;

-- ===== supabase/migrations/20261201000100_agenda.sql =====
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

-- ===== supabase/migrations/20261201000200_catalogo_unico.sql =====
begin;
set local search_path = pg_catalog, public, extensions;

-- Catálogo único: o serviço agendável passa a carregar preço e (opcional) o estilo
-- da prova virtual. Mudança aditiva: linhas antigas continuam válidas (price/style_id nulos).
alter table public.agenda_services
  add column price numeric(8,2) check (price is null or price between 0 and 99999),
  add column style_id text check (style_id is null or style_id ~ '^[a-z0-9-]{2,40}$');

grant insert (shop_id, name, minutes, active, price, style_id),
      update (name, minutes, active, price, style_id)
  on public.agenda_services to authenticated;

-- Mesma assinatura e mesmo tipo de retorno: só o JSON dos serviços ganha campos.
create or replace function public.agenda_catalog(p_slug text)
returns table (shop_name text, whatsapp text, services jsonb)
language sql stable security definer set search_path = '' as $$
  select b.name::text, b.whatsapp::text,
    coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name, 'minutes', s.minutes,
                                                  'price', s.price, 'style_id', s.style_id)
                               order by s.name, s.id)
              from public.agenda_services s where s.shop_id = b.id and s.active), '[]'::jsonb)
  from public.barbershops b where b.slug = p_slug
$$;

-- Semana inteira numa transação: p_days = [{"weekday":1,"opens":"09:00","closes":"19:00"}, ...].
-- Dias ausentes ficam fechados. Invoker: RLS confere que a barbearia é do usuário.
create function public.agenda_set_week(p_shop uuid, p_days jsonb)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  if jsonb_typeof(p_days) <> 'array' then raise exception 'invalid_input'; end if;
  delete from public.agenda_hours where shop_id = p_shop;
  insert into public.agenda_hours(shop_id, weekday, opens, closes)
  select p_shop, (d->>'weekday')::int, (d->>'opens')::time, (d->>'closes')::time
  from jsonb_array_elements(p_days) d;
end $$;
revoke all on function public.agenda_set_week(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.agenda_set_week(uuid, jsonb) to authenticated;
commit;

-- ===== supabase/migrations/20261201000300_endurece_liberar_pendentes.sql =====
begin;
-- liberar_pendentes devolve créditos de gerações travadas. Era executável por qualquer pessoa
-- (anon); agora só roda por dentro das funções que iniciam uma geração.
revoke all on function public.liberar_pendentes() from public, anon, authenticated;

create or replace function public.iniciar_geracao(p_barbershop uuid, p_style text, p_hash text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid; v_cap int; v_hoje int;
  v_dia timestamptz := date_trunc('day', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo';
begin
  if (select auth.uid()) is null then raise exception 'nao_logado'; end if;
  if not exists (select 1 from public.barbershops where id = p_barbershop and owner_id = (select auth.uid())) then
    raise exception 'sem_permissao';
  end if;
  perform public.liberar_pendentes();
  perform 1 from public.credit_wallets where barbershop_id = p_barbershop for update;
  if exists (select 1 from public.generations where barbershop_id = p_barbershop and created_at > now() - interval '10 seconds') then
    raise exception 'muito_rapido';
  end if;
  select value into v_cap from public.app_settings where key = 'daily_global_cap';
  select count(*) into v_hoje from public.generations where created_at >= v_dia and status <> 'failed';
  if v_hoje >= coalesce(v_cap, 0) then raise exception 'teto_diario'; end if;
  update public.credit_wallets set balance = balance - 1, updated_at = now()
    where barbershop_id = p_barbershop and balance > 0;
  if not found then raise exception 'sem_saldo'; end if;
  insert into public.generations(barbershop_id, style_id, input_hash)
    values (p_barbershop, p_style, p_hash) returning id into v_id;
  return v_id;
end $$;

create or replace function public.iniciar_geracao_qr(p_slug text, p_style text, p_hash text, p_nome text, p_whatsapp text, p_consent boolean)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_shop uuid; v_id uuid; v_cap int; v_hoje int; v_wpp text;
  v_dia timestamptz := date_trunc('day', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo';
begin
  if not p_consent then raise exception 'sem_consentimento'; end if;
  v_wpp := regexp_replace(coalesce(p_whatsapp,''), '\D', '', 'g');
  if char_length(v_wpp) not between 10 and 13 then raise exception 'whatsapp_invalido'; end if;
  if char_length(btrim(coalesce(p_nome,''))) < 2 then raise exception 'nome_invalido'; end if;
  select id into v_shop from public.barbershops where slug = p_slug;
  if v_shop is null then raise exception 'barbearia_nao_encontrada'; end if;
  perform public.liberar_pendentes();
  perform 1 from public.credit_wallets where barbershop_id = v_shop for update;
  if exists (select 1 from public.generations where barbershop_id = v_shop and whatsapp = v_wpp and status <> 'failed') then
    raise exception 'whatsapp_ja_usou';
  end if;
  select count(*) into v_hoje from public.generations
    where barbershop_id = v_shop and source = 'qr' and status <> 'failed' and created_at >= v_dia;
  if v_hoje >= 10 then raise exception 'limite_barbearia'; end if;
  select value into v_cap from public.app_settings where key = 'daily_global_cap';
  select count(*) into v_hoje from public.generations where created_at >= v_dia and status <> 'failed';
  if v_hoje >= coalesce(v_cap, 0) then raise exception 'teto_diario'; end if;
  update public.credit_wallets set balance = balance - 1, updated_at = now()
    where barbershop_id = v_shop and balance > 0;
  if not found then raise exception 'sem_saldo'; end if;
  insert into public.generations(barbershop_id, style_id, input_hash, source, whatsapp, nome, consentimento_at)
    values (v_shop, p_style, p_hash, 'qr', v_wpp, btrim(p_nome), now()) returning id into v_id;
  return v_id;
end $$;
commit;

-- ===== supabase/migrations/20261201000400_agenda_dono.sql =====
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

-- ===== supabase/migrations/20261202000100_cancelamento_2h.sql =====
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

-- ===== supabase/migrations/20261202000200_foto_barbearia.sql =====
-- Foto da barbearia (barbeiro, fachada ou logo): pasta pública "barbearia" no Storage.
-- Cada dono só escreve dentro da própria pasta (<id do usuário>/...). Limite de 1 MB, só imagem.
-- (No banco de testes local não existe o Storage: o bloco inteiro é ignorado.)
do $$
begin
  if to_regclass('storage.buckets') is null then return; end if;

  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('barbearia', 'barbearia', true, 1048576, array['image/jpeg', 'image/png', 'image/webp'])
  on conflict (id) do update set public = true, file_size_limit = 1048576,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

  drop policy if exists "dono envia a propria foto" on storage.objects;
  drop policy if exists "dono troca a propria foto" on storage.objects;
  drop policy if exists "dono apaga a propria foto" on storage.objects;

  create policy "dono envia a propria foto" on storage.objects for insert to authenticated
    with check (bucket_id = 'barbearia' and (storage.foldername(name))[1] = (select auth.uid())::text);
  create policy "dono troca a propria foto" on storage.objects for update to authenticated
    using (bucket_id = 'barbearia' and (storage.foldername(name))[1] = (select auth.uid())::text)
    with check (bucket_id = 'barbearia' and (storage.foldername(name))[1] = (select auth.uid())::text);
  create policy "dono apaga a propria foto" on storage.objects for delete to authenticated
    using (bucket_id = 'barbearia' and (storage.foldername(name))[1] = (select auth.uid())::text);
end $$;

-- ===== supabase/migrations/20261202000300_foto_barbearia_leitura.sql =====
-- O envio da foto usa "upsert" (trocar a foto reaproveita o mesmo arquivo); o Storage exige permissão de LEITURA
-- para isso. Sem esta política o envio falhava com "Não deu para enviar a foto". Cada dono lê só a própria pasta.
-- (No banco de testes local não existe o Storage: o bloco é ignorado.)
do $$
begin
  if to_regclass('storage.objects') is null then return; end if;
  drop policy if exists "dono le a propria foto" on storage.objects;
  create policy "dono le a propria foto" on storage.objects for select to authenticated
    using (bucket_id = 'barbearia' and (storage.foldername(name))[1] = (select auth.uid())::text);
end $$;

-- ===== supabase/migrations/20261204000100_assinatura.sql =====
begin;
-- Assinatura simples do piloto (decisão do Miranda em 04/12/2026):
-- 30 dias grátis a partir da criação da barbearia; depois, Pix manual (R$ 29,90 de fundador) e o dono
-- da plataforma libera +30 dias no /dono. Indicação: quem indica ganha 1 mês quando o indicado paga
-- (o dono aplica pelo mesmo botão).

alter table public.barbershops
  add column if not exists pago_ate timestamptz,
  add column if not exists indicado_por_slug text;

-- Barbearias que já existiam (testes do Miranda) não caem no bloqueio.
update public.barbershops set pago_ate = '2027-01-31 23:59:59-03' where pago_ate is null and created_at < '2026-12-04';

-- Até quando a barbearia pode usar o app.
create or replace function public.acesso_ate(p_created timestamptz, p_pago timestamptz)
returns timestamptz language sql immutable set search_path = '' as $$
  select greatest(p_created + interval '30 days', coalesce(p_pago, '-infinity'::timestamptz))
$$;

-- O barbeiro edita a própria barbearia, mas NÃO mexe em pago_ate nem em quem indicou (só o dono da plataforma).
create or replace function public.protege_assinatura()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if public.eh_dono() then return new; end if;
  if tg_op = 'INSERT' then
    new.pago_ate := null;
    if new.indicado_por_slug is not null
       and (new.indicado_por_slug = new.slug
            or not exists (select 1 from public.barbershops where slug = new.indicado_por_slug)) then
      new.indicado_por_slug := null;
    end if;
  else
    new.pago_ate := old.pago_ate;
    new.indicado_por_slug := old.indicado_por_slug;
  end if;
  return new;
end $$;
drop trigger if exists protege_assinatura on public.barbershops;
create trigger protege_assinatura before insert or update on public.barbershops
  for each row execute function public.protege_assinatura();

-- Página pública: a agenda da barbearia está liberada?
create or replace function public.barbearia_ativa(p_slug text)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select public.acesso_ate(created_at, pago_ate) > now() from public.barbershops where slug = p_slug), false)
$$;

-- Painel do dono: situação de cada barbearia.
create or replace function public.dono_assinaturas()
returns table (id uuid, nome text, slug text, criada timestamptz, pago_ate timestamptz, acesso_ate timestamptz,
               indicado_por text, indicacoes bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.eh_dono() then raise exception 'sem_permissao'; end if;
  return query
    select b.id, b.name, b.slug, b.created_at, b.pago_ate, public.acesso_ate(b.created_at, b.pago_ate),
           b.indicado_por_slug, (select count(*) from public.barbershops i where i.indicado_por_slug = b.slug)
    from public.barbershops b order by public.acesso_ate(b.created_at, b.pago_ate);
end $$;

-- Painel do dono: liberar dias (pagamento do Pix ou prêmio de indicação). Soma a partir do fim do acesso atual
-- (ou de hoje, se já venceu).
create or replace function public.dono_liberar(p_shop uuid, p_dias int)
returns timestamptz language plpgsql security definer set search_path = '' as $$
declare v timestamptz;
begin
  if not public.eh_dono() then raise exception 'sem_permissao'; end if;
  if p_dias is null or p_dias < 1 or p_dias > 400 then raise exception 'dias_invalidos'; end if;
  update public.barbershops
     set pago_ate = greatest(public.acesso_ate(created_at, pago_ate), now()) + make_interval(days => p_dias)
   where id = p_shop returning pago_ate into v;
  if v is null then raise exception 'barbearia_nao_encontrada'; end if;
  return v;
end $$;

revoke all on function public.acesso_ate(timestamptz, timestamptz) from public, anon, authenticated;
revoke all on function public.protege_assinatura() from public, anon, authenticated;
revoke all on function public.barbearia_ativa(text) from public, anon, authenticated;
revoke all on function public.dono_assinaturas() from public, anon, authenticated;
revoke all on function public.dono_liberar(uuid, int) from public, anon, authenticated;
grant execute on function public.acesso_ate(timestamptz, timestamptz) to authenticated;
grant execute on function public.barbearia_ativa(text) to anon, authenticated;
grant execute on function public.dono_assinaturas() to authenticated;
grant execute on function public.dono_liberar(uuid, int) to authenticated;
commit;

-- ===== supabase/migrations/20261204000200_indicacao_3.sql =====
begin;
-- Indicação (decisão do Miranda em 04/12/2026): a cada 3 barbearias indicadas que PAGAM, quem indicou ganha 1 mês grátis.
-- "Pagante" = indicado com pago_ate preenchido (só o dono da plataforma preenche, ao confirmar o Pix).
alter table public.barbershops add column if not exists premios_indicacao int not null default 0;

create or replace function public.protege_assinatura()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if public.eh_dono() then return new; end if;
  if tg_op = 'INSERT' then
    new.pago_ate := null;
    new.premios_indicacao := 0;
    if new.indicado_por_slug is not null
       and (new.indicado_por_slug = new.slug
            or not exists (select 1 from public.barbershops where slug = new.indicado_por_slug)) then
      new.indicado_por_slug := null;
    end if;
  else
    new.pago_ate := old.pago_ate;
    new.indicado_por_slug := old.indicado_por_slug;
    new.premios_indicacao := old.premios_indicacao;
  end if;
  return new;
end $$;

drop function if exists public.dono_assinaturas();
create function public.dono_assinaturas()
returns table (id uuid, nome text, slug text, whatsapp text, criada timestamptz, pago_ate timestamptz, acesso_ate timestamptz,
               indicado_por text, indicacoes bigint, indicados_pagantes bigint, premios int, agendamentos_30d bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.eh_dono() then raise exception 'sem_permissao'; end if;
  return query
    select b.id, b.name, b.slug, b.whatsapp, b.created_at, b.pago_ate, public.acesso_ate(b.created_at, b.pago_ate),
           b.indicado_por_slug,
           (select count(*) from public.barbershops i where i.indicado_por_slug = b.slug),
           (select count(*) from public.barbershops i where i.indicado_por_slug = b.slug and i.pago_ate is not null),
           b.premios_indicacao,
           (select count(*) from public.agenda_bookings a where a.shop_id = b.id and a.cancelled_at is null
              and a.starts_at > now() - interval '30 days')
    from public.barbershops b order by public.acesso_ate(b.created_at, b.pago_ate);
end $$;

-- Dá o mês de prêmio só se houver um bloco de 3 pagantes ainda não premiado.
create or replace function public.dono_premiar_indicacao(p_shop uuid)
returns timestamptz language plpgsql security definer set search_path = '' as $$
declare v_slug text; v_premios int; v_pag bigint; v timestamptz;
begin
  if not public.eh_dono() then raise exception 'sem_permissao'; end if;
  select slug, premios_indicacao into v_slug, v_premios from public.barbershops where id = p_shop for update;
  if v_slug is null then raise exception 'barbearia_nao_encontrada'; end if;
  select count(*) into v_pag from public.barbershops where indicado_por_slug = v_slug and pago_ate is not null;
  if v_pag / 3 <= v_premios then raise exception 'sem_premio_disponivel'; end if;
  update public.barbershops
     set pago_ate = greatest(public.acesso_ate(created_at, pago_ate), now()) + interval '30 days',
         premios_indicacao = premios_indicacao + 1
   where id = p_shop returning pago_ate into v;
  return v;
end $$;

revoke all on function public.dono_assinaturas(), public.dono_premiar_indicacao(uuid) from public, anon, authenticated;
grant execute on function public.dono_assinaturas(), public.dono_premiar_indicacao(uuid) to authenticated;
commit;

-- ===== supabase/novo-projeto/90-permissoes.sql =====
-- PERMISSÕES das tabelas e funções da prova virtual. Tudo fechado e só abre o que o app usa
-- (igual ao banco atual, mas SEM os privilégios TRUNCATE/REFERENCES/TRIGGER que o Supabase dava por padrão).
-- As permissões da agenda ficam nas próprias migrations 20261201000100 a 400.
revoke all on public.app_settings, public.platform_admins, public.barbershops, public.credit_wallets,
  public.generations, public.interessados, public.precos_estilos from public, anon, authenticated;
grant select, insert, update on public.barbershops to authenticated;
grant select on public.credit_wallets, public.generations, public.interessados to authenticated;
grant select, insert, update, delete on public.precos_estilos to authenticated;

revoke all on function
  public.barbearia_publica(text), public.concluir_geracao(uuid, boolean, text), public.concluir_geracao_qr(uuid, boolean),
  public.criar_carteira(), public.eh_dono(), public.iniciar_geracao(uuid, text, text),
  public.iniciar_geracao_qr(text, text, text, text, text, boolean), public.liberar_pendentes(),
  public.marcar_interesse(uuid), public.painel_dono(),
  public.registrar_interessado(text, text, text, text, text, boolean)
  from public, anon, authenticated;
-- Cliente sem login (link/QR da barbearia):
grant execute on function
  public.barbearia_publica(text), public.concluir_geracao_qr(uuid, boolean),
  public.iniciar_geracao_qr(text, text, text, text, text, boolean), public.marcar_interesse(uuid),
  public.registrar_interessado(text, text, text, text, text, boolean)
  to anon, authenticated;
-- Barbeiro logado:
grant execute on function
  public.concluir_geracao(uuid, boolean, text), public.eh_dono(), public.iniciar_geracao(uuid, text, text), public.painel_dono()
  to authenticated;
-- criar_carteira() (gatilho) e liberar_pendentes() só rodam por dentro de outras funções.

-- Objetos novos já nascem fechados: cada migration precisa conceder o que quiser abrir.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on functions from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;

-- ===== supabase/novo-projeto/99-dados-iniciais.sql =====
-- Configuração mínima da plataforma (valores do banco atual). Custo e teto diário da IA.
insert into public.app_settings(key, value) values ('custo_geracao_centavos', 25), ('daily_global_cap', 40)
on conflict (key) do nothing;

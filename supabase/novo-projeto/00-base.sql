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

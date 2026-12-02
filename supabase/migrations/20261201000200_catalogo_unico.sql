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

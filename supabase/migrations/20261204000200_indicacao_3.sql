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

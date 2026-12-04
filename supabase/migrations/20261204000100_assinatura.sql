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

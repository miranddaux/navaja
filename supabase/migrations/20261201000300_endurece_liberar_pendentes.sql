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

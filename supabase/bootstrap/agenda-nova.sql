-- Opcional: somente para um projeto Supabase vazio. Em uma base existente,
-- a primeira instrução falha e a transação inteira é desfeita.
begin;
create table public.barbershops (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references auth.users(id),
  name text not null check (length(trim(name)) between 2 and 80),
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,40}$'),
  whatsapp text not null check (whatsapp ~ '^55[0-9]{10,11}$')
);
alter table public.barbershops enable row level security;
revoke all on public.barbershops from public, anon, authenticated;
grant select, insert (owner_id, name, slug, whatsapp) on public.barbershops to authenticated;
create policy shop_read on public.barbershops for select to authenticated
  using (owner_id = (select auth.uid()));
create policy shop_create on public.barbershops for insert to authenticated
  with check (owner_id = (select auth.uid()));
commit;

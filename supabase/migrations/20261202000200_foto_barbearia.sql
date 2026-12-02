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

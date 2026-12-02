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

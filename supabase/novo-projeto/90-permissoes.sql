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

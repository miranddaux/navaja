-- Configuração mínima da plataforma (valores do banco atual). Custo e teto diário da IA.
insert into public.app_settings(key, value) values ('custo_geracao_centavos', 25), ('daily_global_cap', 40)
on conflict (key) do nothing;

# Checklist de lançamento do MVP (atualizado em 02/12/2026)

## Já verificado
- Build de produção completo (25 rotas) e 15 testes passando (agenda, travas de crédito, esquema do banco, rosto).
- Banco: RLS em todas as tabelas, permissões fechadas, varredura de segurança do Supabase sem erro grave.
- Esquema do banco 100% no Git (`supabase/novo-projeto/`), conferido idêntico ao banco real.

## Bloqueadores (sem isso não lança)
1. **Aplicar** no Supabase a migration `20261202000100_cancelamento_2h.sql` (cliente só cancela até 2 h antes). Pronta e testada, falta autorização.
2. **Gemini**: ativar faturamento, guardar `GEMINI_API_KEY` como secret no Worker, fazer 1 geração real e confirmar o modelo (`gemini-3.1-flash-image`). Medir o tempo de CPU da rota da selfie no Workers Free.
3. **E-mail do código**: o e-mail padrão do Supabase limita a poucos envios por hora. Configurar SMTP próprio (Resend) e o modelo de e-mail com `{{ .Token }}`. Testar entrega em Gmail e Outlook (spam).
4. **Deploy no Cloudflare** (só no computador do Miranda): `npm run build:worker` e `npm run deploy:worker`, com as variáveis `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SITE_URL`. Depois, endereço do site em *Redirect URLs* do Supabase e teste de instalação do PWA em Android e iPhone.
5. **Fontes**: trocar a Cabinet Grotesk do pacote Befonts (uso pessoal) pela da Fontshare (o script já baixa; remover os `.otf` do Git).
6. **Fotos de manequim que faltam**: `reflexo-alinhado`, `nevou-topete`, `topete`, `undercut` e `nevou` (refazer em creme).
7. **Termos e Privacidade**: revisão jurídica e contato LGPD.

## Primeira semana depois de lançar
- Backup diário (GitHub Action + `pg_dump`) ou plano Pro do Supabase (o Free pausa por inatividade e não tem backup diário).
- Mover o Supabase para São Paulo (`supabase/novo-projeto/LEIA-ME.md`).
- Avisos no celular (push do PWA): barbeiro ser avisado na hora de cancelamento do cliente.
- Erros em produção (Sentry) e teste com 1 a 2 barbearias piloto.

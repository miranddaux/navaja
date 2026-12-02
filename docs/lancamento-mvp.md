# Checklist para subir o app 100% (atualizado em 02/12/2026)

## Pronto e verificado
- Build de produção (25 rotas) e **pacote do Cloudflare**: 1,8 MB compactado, abaixo do limite de 3 MB do plano gratuito.
- 15 testes passando (agenda, travas de crédito, esquema do banco, rosto). Segurança do Supabase sem erro grave.
- Banco real **idêntico** ao Git, já com a regra de cancelar só até 2 h antes.
- Fotos do catálogo: **14 de 14** (Fim de Ano 6, Cortes 8). Fontes de licença pessoal removidas do projeto.

## O que falta (só você consegue fazer), na ordem

### 1. Domínio + e-mail do código (BLOQUEADOR)
O e-mail padrão do Supabase só envia para a equipe do projeto. Para qualquer barbeiro receber o código, precisa de SMTP próprio, e isso exige um domínio.
1. Registrar um domínio (ex.: registro.br, `.com.br`).
2. Criar conta em resend.com, *Domains → Add Domain*, e copiar os registros de DNS (SPF/DKIM) para o painel do domínio. Esperar ficar "Verified".
3. Criar uma *API Key* no Resend (guardar só no gerenciador de senhas).
4. Supabase → *Authentication → SMTP Settings*: ativar SMTP próprio. Host `smtp.resend.com`, porta `465`, usuário `resend`, senha = a API Key, remetente `nao-responda@SEUDOMINIO`.
5. Supabase → *Authentication → Email Templates* (*Magic Link* e *Confirm signup*): o texto precisa conter `{{ .Token }}`.
6. Testar: pedir o código para um Gmail e um Outlook e conferir se não cai no spam.

### 2. Gemini (BLOQUEADOR da prova virtual)
1. aistudio.google.com: ativar o faturamento do projeto e criar a chave de API.
2. No arquivo `.env.local`, linha `GEMINI_API_KEY=sua-chave` (nunca no Git).
3. `npm run dev`, abrir `/b/barbearia-do-ze/nevou`, gerar com uma selfie. Conferir que a imagem aparece e que o painel registra a geração.
4. Se der erro de cota (429), o faturamento ainda não está ativo.

### 3. Deploy no Cloudflare (BLOQUEADOR)
1. Conta gratuita em cloudflare.com. No terminal: `npx wrangler login` e `npx wrangler whoami`.
2. `npm run build:worker` e depois `npm run deploy:worker`. O Wrangler mostra o endereço (`https://navaja-agenda....workers.dev`).
3. Colocar esse endereço em `NEXT_PUBLIC_SITE_URL` no `.env.local` e repetir o passo 2 (o endereço entra no build).
4. Guardar a chave: `npx wrangler secret put GEMINI_API_KEY` (cola a chave quando pedir).
5. Supabase → *Authentication → URL Configuration*: *Site URL* = o endereço; *Redirect URLs* = o endereço + `/**`.
6. No celular: abrir o endereço e instalar. Android: menu do navegador, *Instalar app*. iPhone: Safari, *Compartilhar*, *Adicionar à Tela de Início*.
7. Cloudflare → *Workers → Metrics*: olhar o tempo de CPU depois de gerar umas imagens (limite de 10 ms no plano gratuito; se estourar, me avise).

### 4. Textos legais
Revisão de um advogado nos Termos e na Privacidade, e um contato de privacidade (e-mail ou WhatsApp) para eu colocar na página.

### 5. Roteiro de teste de ponta a ponta (30 minutos, no celular)
1. Criar conta com seu e-mail e cadastrar a barbearia.
2. Configurações: serviços e expediente. Abrir o link público.
3. Ler o QR em outro celular: gerar a prova virtual, agendar e conferir a confirmação.
4. Voltar à página da barbearia: o horário marcado aparece? Cancelar a mais de 2 h: libera? Agendar de novo dentro de 2 h: bloqueia?
5. Agenda do barbeiro: tocar no horário, remarcar, avisar no WhatsApp, dar baixa com Veio/Faltou.
6. Painel do dono: entrar com a conta de dono e conferir os números.

## Recomendado antes de convidar barbearias
- **Mover o Supabase para São Paulo** (guia em `supabase/novo-projeto/LEIA-ME.md`): os cliques ficam bem mais rápidos e hoje só há dados de teste.
- **Plano Pro do Supabase** (o gratuito pausa por inatividade e não faz backup diário) e backup diário.
- Teste com 1 a 2 barbearias piloto antes do lançamento geral.

## Depois do lançamento
- Avisos no celular (push) para o barbeiro saber na hora de um cancelamento.
- Registro de erros (Sentry).

# Navaja · agenda da barbearia

Um barbeiro atende por agenda diária. O cliente escolhe serviço e horário em `/b/<slug>`, confirma sem conta e recebe um link privado para consultar ou cancelar. O barbeiro entra por código de e-mail, cria agendamentos manuais e abre conversas pelo WhatsApp.

## Rodar no computador

Use Node 24.22.3, npm e um projeto Supabase de desenvolvimento preparado conforme a próxima seção. No PowerShell, a partir da pasta do projeto:

```powershell
Copy-Item .env.example .env.local
# Preencha .env.local com os dados públicos do projeto de desenvolvimento.
npm.cmd ci
npm.cmd run dev
```

Abra [o aplicativo local](http://localhost:3000). O primeiro acesso passa pelo login e cadastro da barbearia. Em **Serviços e expediente**, adicione um serviço ativo, abra um dia da semana e salve o expediente. Na **Agenda**, use **Copiar link público**. Em outro navegador, abra o link, escolha o dia configurado e confirme uma reserva. Endereços localhost só abrem na máquina que executa o servidor.

O build obtém Cabinet Grotesk da Fontshare, verifica o SHA-256 do WOFF2 e hospeda a fonte junto com a aplicação. O primeiro build precisa de acesso à Fontshare. As fontes da demo com licença de uso pessoal deixaram de ser importadas. Consulte a [licença da Fontshare](https://www.fontshare.com/licenses/itf-ffl).

## Preparar o Supabase

- **Projeto Supabase novo e vazio**. No SQL Editor desse projeto, execute primeiro [o bootstrap de barbearias](supabase/bootstrap/agenda-nova.sql) e depois [a migration da agenda](supabase/migrations/20261201000100_agenda.sql). O bootstrap cria a tabela mínima de barbearias, a relação com `auth.users` e as políticas de leitura e criação pelo próprio dono. A aplicação usa o schema `public` da Data API.
- **Projeto da demo**. A base antiga foi aplicada fora do Git. Obtenha uma cópia de homologação do schema e reveja as políticas existentes antes de aplicar **somente** a migration da agenda nessa cópia. Ela depende de `barbershops(id uuid, owner_id uuid, name, slug, whatsapp)`, do vínculo entre dono e barbearia e da extensão PostgreSQL `btree_gist`. O bootstrap é exclusivo de projeto vazio. Os SQLs de agenda são transacionais. O histórico conhecido está no [registro de migrations](supabase/migrations/README.md).

Consultas de inspeção, sem dados de clientes:

```sql
select column_name, data_type from information_schema.columns
where table_schema = 'public' and table_name = 'barbershops';
select policyname, roles, cmd, qual, with_check from pg_policies
where schemaname = 'public' and tablename = 'barbershops';
select conname, pg_get_constraintdef(oid) from pg_constraint
where conrelid = 'public.barbershops'::regclass;
```

Confira se cada barbeiro só pode ler e criar sua própria barbearia e se a titularidade de uma barbearia alheia não pode ser alterada. A migration recusa uma tabela-base com RLS desativada. O teste automatizado cobre o bootstrap versionado. Políticas e funções antigas específicas da conta exigem conferência na cópia real.

Em **Authentication**, habilite login e cadastro por e-mail, configure OTP de seis dígitos e inclua `{{ .Token }}` nos modelos de confirmação de cadastro e de magic link. Configure **Site URL** com a origem correta e autorize `<origem>/auth/callback` nas URLs de redirecionamento. Para atender um barbeiro externo à equipe do projeto, configure SMTP próprio no Supabase e valide a entrega na caixa dele. O SMTP padrão hospedado restringe os destinatários à equipe. [Documentação do Supabase](https://supabase.com/docs/guides/auth/auth-smtp)

### Variáveis

| Nome | Onde | Valor |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Desenvolvimento e build do Worker | URL do projeto Supabase escolhido |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Desenvolvimento e build do Worker | Chave pública *publishable* ou *anon* do mesmo projeto |
| `NEXT_PUBLIC_SITE_URL` | Opcional, desenvolvimento e build | Origem HTTPS do aplicativo, sem barra final. Em branco, o login usa a origem do navegador |

As variáveis `NEXT_PUBLIC_*` são públicas e entram no bundle no build. Reconstrua o Worker ao mudar o projeto. Credenciais SMTP pertencem ao painel do Supabase. O fluxo de agenda funciona com a chave pública e RLS. Mantenha chave `service_role`, senha do banco, tokens Cloudflare e credenciais de terceiros fora de `.env.example` e do Git.

## Publicar em Cloudflare Workers Free

O projeto entrega um Worker com assets estáticos e SSR. O build usa o Next.js original e o adaptador OpenNext. Na branch de origem, `vinext check` informou que o carregador Turbopack usado pelo Tailwind seria ignorado e que o suporte a `cacheComponents` era parcial. A configuração adotada preserva o carregador e desativa o pré-carregamento parcial da demo. A agenda consulta o banco em tempo de requisição. O adaptador classifica o middleware Node como experimental. O teste em workerd cobre redirecionamento, OTP e navegação autenticada. [Guia de Next.js](https://developers.cloudflare.com/workers/framework-guides/web-apps/nextjs/) · [Adaptador OpenNext](https://developers.cloudflare.com/workers/framework-guides/web-apps/opennext/)

1. Escolha uma conta no plano **Workers Free**, um subdomínio `workers.dev` e um nome de Worker ainda livre. O nome em [wrangler.jsonc](wrangler.jsonc) é `navaja-agenda`. Confira a conta e o nome antes do primeiro deploy para evitar substituir outro aplicativo.
2. Instale com `npm ci` e forneça as variáveis públicas do ambiente escolhido no shell de build ou em `.env.local`. Rode os comandos abaixo. A prévia usa o runtime local da Cloudflare. Um projeto Supabase de homologação permite testar a reserva completa antes da publicação.
3. Quando a publicação estiver autorizada, autentique-se com `npx wrangler login`, confira a conta com `npx wrangler whoami` e execute `npm run deploy:worker` na mesma cópia que gerou o bundle. O Wrangler retorna o endereço HTTPS real. Use esse endereço na configuração de Auth. O domínio `navaja.app` não é necessário para o piloto.

```sh
npm run lint
npm test
npm run build:worker
npx wrangler deploy --dry-run
npm run preview:worker
```

O script de build do Worker já executa `npm run build` e a checagem TypeScript. Para Workers Builds conectado ao GitHub, configure Node 24, as variáveis de **build** acima, build `npm run build:worker` e deploy `npm run deploy:worker` apenas na branch que você escolher publicar. O PR pode ser revisado e testado localmente.

A configuração usa apenas o binding de assets. O plano Free documenta 100 mil requisições por dia e 10 ms de CPU por invocação. O dry-run mede o pacote. A margem de CPU do SSR precisa ser medida na conta real em **Workers → Metrics**. [Limites do Workers](https://developers.cloudflare.com/workers/platform/limits/)

## Testar

- `npm test` inicia PostgreSQL 17 descartável em loopback. Aplica o bootstrap e a migration e testa duas conexões simultâneas, idempotência, sobreposição parcial, intervalos adjacentes, cancelamento, RLS e duas barbearias no mesmo horário. Execute com um usuário comum do sistema.
- `npm run lint` e `npm run build` verificam ESLint, compilação e tipos.
- `npm run test:browser` testa a aplicação em modo de produção. Use um Worker local ou `npm run build && npm start` com um Supabase **local descartável**, SMTP capturado em Mailpit e modelos com `{{ .Token }}`. Instale Chromium com `npx playwright install chromium`. A suíte usa `TEST_APP_URL` (padrão `http://127.0.0.1:3000`), `TEST_MAILPIT_URL` (padrão `http://127.0.0.1:54324`) e, opcionalmente, `TEST_CHROMIUM` para selecionar um Chromium instalado. Cria uma barbearia de teste com nome único a cada execução. Use a origem escolhida também na configuração local de Auth.
- A PWA oferece instalação em navegadores compatíveis em HTTPS ou localhost. No Chrome, use o comando de instalação do navegador. No iPhone, use **Compartilhar → Adicionar à Tela de Início**. Consultas e alterações da agenda exigem conexão.

O [relatório de validação](docs/agenda-validacao.md) registra a evidência e as pendências para o primeiro piloto.

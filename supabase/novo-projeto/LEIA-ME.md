# Mover o Supabase para São Paulo (sa-east-1)

**Por quê:** hoje o banco está em Oregon (EUA). Cada consulta leva ~200 ms vindo do Brasil; em São Paulo leva ~30 ms.
O Supabase não troca a região de um projeto: cria-se um projeto novo e passa-se tudo para ele. Como só há dados de teste,
**não copiamos dados**: o esquema (tabelas, regras, funções, permissões) vai inteiro e a barbearia é recriada em 2 minutos.

O que está pronto neste diretório (testado em banco limpo, `tests/novo-projeto.test.mjs`):

| Arquivo | Para quê |
|---|---|
| `schema-completo.sql` | Tudo em um arquivo: base da prova virtual + agenda + permissões + configuração inicial. É este que se cola no Supabase. |
| `00-base.sql`, `90-permissoes.sql`, `99-dados-iniciais.sql` | Os pedaços de origem (nunca editar o arquivo completo à mão: `node scripts/montar-novo-projeto.mjs`). |
| `impressao-digital.sql` | Compara a estrutura do banco antigo com a do novo. |

A estrutura gerada é **idêntica** à do banco atual (comparadas as 10 impressões digitais em 02/12/2026), com uma diferença de propósito:
o banco novo nasce **sem** as permissões `TRUNCATE`, `REFERENCES` e `TRIGGER` que o Supabase dá por padrão ao público e ao usuário logado,
e tudo o que for criado no futuro já nasce fechado.

## Passo a passo

1. **Criar o projeto** em supabase.com: *New project* → nome `navaja-sp` → **Region: South America (São Paulo)** → crie uma senha forte do banco
   (guarde no gerenciador de senhas; não cole em chat nem no Git). Aguarde ficar verde.
2. **Aplicar o esquema:** *SQL Editor* → *New query* → cole o conteúdo de `schema-completo.sql` → *Run*. Deve terminar com "Success". (Ou me passe o ID do projeto novo que eu aplico por aqui.)
3. **Conferir:** rode `impressao-digital.sql` no projeto novo e no antigo. Os 10 códigos da coluna `h` têm que ser iguais.
4. **Configurar o login** (*Authentication*):
   - *Providers → Email* ligado, código de **6 dígitos**.
   - *Email Templates* (Magic Link e Confirm signup): incluir `{{ .Token }}` no texto, para o código aparecer no e-mail.
   - *URL Configuration*: *Site URL* `http://localhost:3000`; *Redirect URLs* `http://localhost:3000/**` e o endereço do Cloudflare quando existir.
   - *Project Settings → JWT Keys*: conferir que a chave atual é **ECC (P-256)**. É o que deixa o login rápido (`getClaims`).
5. **Apontar o app para o projeto novo** (*Project Settings → API Keys*): troque no `.env.local`
   `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` (a chave *publishable*, nunca a `service_role`). No Cloudflare, as mesmas duas variáveis
   (elas entram no build: depois de trocar, publique de novo).
6. **Primeiro acesso:** entre com seu e-mail e recrie a barbearia (pode usar o mesmo endereço `barbearia-do-ze`, o QR impresso aponta para o site, não para o Supabase),
   os serviços e o expediente.
7. **Virar dono da plataforma** (SQL Editor do projeto novo, trocando pelo seu e-mail):
   ```sql
   insert into public.platform_admins select id from auth.users where email = 'SEU_EMAIL_AQUI';
   ```
8. **Testar:** agenda (criar, remarcar, cancelar), Configurações, link público `/b/<slug>` e o painel do dono.
9. **Manter o projeto antigo** por uns 7 dias como segurança (só pausar, não apagar). Para voltar atrás basta trocar as duas variáveis de volta.

## Atenção antes de abrir para barbearias
- **Plano Free pausa após 7 dias sem uso e não tem backup diário.** Para produção, o plano Pro resolve os dois (e a regra do projeto é só gastar com receita: decidir o momento).
- O backup diário (GitHub Action + `pg_dump`, previsto no projeto) **ainda não existe no repositório**: criar já apontando para o projeto novo.
- Chaves nunca vão para o Git: senha do banco, `service_role` e `GEMINI_API_KEY` ficam só nos segredos do Cloudflare.

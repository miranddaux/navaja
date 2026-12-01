# Validação do MVP de agendamento

Em 1º de dezembro de 2026, o fluxo individual passou em uma instalação limpa do código da revisão `0864826`, com Chromium e o runtime local de Cloudflare Workers. A barbearia e os clientes usados nos testes eram fictícios. Esta entrega prepara o piloto para homologação.

## Ponto de partida

A branch `claude/tender-bardeen-wakxj7` estava em `deb7bdc`. `CLAUDE.md` descrevia a demo Operação Nevou e a agenda como entrega futura. `AGENTS.md` orientava consultar a documentação da versão instalada do Next.js. A auditoria encontrou login OTP, onboarding com `barbershops.owner_id`, Supabase SSR, tokens visuais e componentes reutilizáveis. A raiz e a navegação apontavam para o catálogo. O manifesto iniciava em `/fim-de-ano`. A hospedagem versionada era Netlify. Havia um relato de migrations aplicadas diretamente no Supabase e nenhum arquivo SQL executável no histórico presente da branch.

## Fluxo entregue

| Quem | O que consegue fazer | Implementação |
| --- | --- | --- |
| Barbeiro | Entrar por e-mail, criar a barbearia, definir serviços e duração, ativar ou fechar cada dia da semana | `src/app/login`, `barbearia/nova`, `(app)/configuracao` |
| Barbeiro | Consultar a agenda por dia, incluir um cliente manualmente, abrir conversa no WhatsApp e cancelar uma reserva futura | `src/app/(app)/agenda` |
| Cliente | Abrir o link da barbearia sem conta, ver horários que comportam o serviço, confirmar e voltar ao comprovante privado | `src/app/b/[slug]/page.tsx`, `src/components/agenda/BookingForm.tsx`, `src/app/reserva` |
| Cliente | Cancelar com confirmação e voltar a encontrar o horário disponível | Funções `agenda_cancel` e `agenda_slots` |
| Usuário de celular | Abrir como PWA e receber orientação quando estiver offline | `manifest.ts`, ícones PNG e `public/sw.js` |

A agenda considera um profissional por barbearia, horário de Brasília, um intervalo de expediente por dia da semana, opções a cada 15 minutos e reservas até 60 dias à frente. A duração é configurável de 5 a 480 minutos. Um dia começa fechado até o barbeiro publicar o expediente. O nome e a duração do serviço ficam registrados no momento da reserva. Editar um serviço ou expediente preserva os compromissos já confirmados.

A navegação do piloto oferece **Agenda** e **Serviços e expediente**. O proxy encaminha os antigos links da demo para a agenda ou a página pública da barbearia e desativa os endpoints HTTP de simulação e QR. O código da demo continua disponível no repositório. A agenda dispensa Gemini, créditos, assinaturas e financeiro.

## Evidências de execução

| Verificação | Resultado observado |
| --- | --- |
| Instalação e análise estática | `npm ci` em um worktree novo. `npm run lint` encerrou com código 0. |
| Build de produção | Next.js 16.4.6 compilou e concluiu a verificação TypeScript. OpenNext 1.20.19 gerou `.open-next/worker.js`. |
| PostgreSQL 17.12 | Os três testes de integração passaram, incluindo conflito parcial real entre duas sessões. A segunda tentativa estava bloqueada no PostgreSQL antes do commit da primeira sessão. Houve uma confirmação e um retorno de indisponibilidade. |
| Isolamento e consistência | O papel anônimo não conseguiu ler os contatos. O outro dono não conseguiu ler clientes, alterar serviços ou cancelar reservas da primeira barbearia. Duas lojas puderam usar o mesmo horário. Repetir uma reserva com a mesma chave preservou uma única linha. Uma reserva adjacente foi aceita. Cancelar liberou o intervalo. |
| Fluxo no Chromium | Worker servido pelo Wrangler, Supabase Auth 2.199.0, PostgREST 16.6, PostgreSQL local e SMTP capturado pelo Mailpit. O teste leu o OTP do e-mail, cadastrou a barbearia, salvou serviço e expediente, reservou em um segundo navegador sem login, atualizou o comprovante e confirmou a presença da reserva na agenda. Criou um horário manual, cancelou pelos dois fluxos e verificou a vaga liberada. A resposta autenticada da agenda incluiu `no-store`. |
| PWA | O segundo teste de navegador passou em um perfil Chromium persistente. O navegador retornou zero erros de instalação, o service worker ficou ativo e a navegação offline abriu a orientação. O Cache Storage ficou vazio. |
| Workers Free | Wrangler 4.169.1 empacotou o Worker em dry-run com **1.784,80 KiB gzip** e o binding `ASSETS`. O pacote executou os dois testes no workerd local. |

Testes executáveis em [PostgreSQL](../tests/agenda.test.mjs) e [Chromium](../tests/browser/agenda.spec.ts). Comandos e variáveis no [guia de deploy](../README.md).

## Dados e limites do piloto

- A constraint de exclusão GiST considera o identificador da barbearia e o intervalo PostgreSQL `[início, fim)` das reservas ativas. A listagem de vagas e a inserção usam a mesma duração e o mesmo expediente. A validação final acontece no banco para os dois fluxos.
- Nome e telefone ficam na tabela privada de reservas. A página pública recebe o nome da barbearia, o contato comercial, os serviços e os horários livres. O comprovante exibe serviço, dia e estado da reserva. A chave privada fica no fragmento do link e só seu hash é persistido no banco. Quem recebe esse link pode cancelar a reserva futura, portanto ele deve ficar com o cliente.
- O WhatsApp abre uma conversa por `wa.me`. O teste verificou o destino do link. O envio da mensagem depende da pessoa. O número que o cliente fornece não passa por verificação de titularidade. O piloto não inclui defesa dedicada contra preenchimento abusivo das vagas nem expurgo automático de contatos.
- O pacote foi validado contra um schema novo e descartável. Para reutilizar a conta Supabase antiga, ainda é necessário homologar as políticas e o vínculo dono/barbearia sobre uma cópia do schema real. Para o primeiro cliente externo, verificar também a entrega de e-mail pelo SMTP configurado.
- A publicação em HTTPS, o consumo de CPU na conta Workers Free e a instalação em um telefone físico da barbearia permanecem como verificações do piloto. A entrega termina no PR, com o banco e as credenciais de produção fora dos testes.

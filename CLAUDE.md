# Navaja — contexto para o Claude Code

Handoff completo (PDF): `docs/navaja-contexto.pdf`. Resumo:

**O que é:** PWA para barbeiros — agenda, financeiro simples e prova virtual de corte e cor com IA. Barbeiro usa app instalado; cliente usa link no navegador. Foco: barbearias da Zona Norte de São José do Rio Preto (SP). Porta de entrada (dez/2026): "Operação Nevou".
**Design:** Figma https://www.figma.com/design/QhJkABBJzXxZxJCfdd0wbJ/ (Fase 7 > UI Final, 8 telas MVP). Escuro e premium, destaque caramelo, grid de 8 pt.

**Sobre o dono:** Miranda, designer de produto, iniciante em programação, Windows + VS Code. Explique em linguagem simples, diga sempre o próximo passo, prefira soluções simples e estáveis.

**Regras de negócio:**
1. Custo só sobe quando a receita sobe (planos gratuitos até haver pagantes).
2. Nunca guardar dados de cartão (só token/ID via Asaas).
3. IA com travas: chave só no servidor; geração = checa login → checa saldo → desconta 1 crédito (transação atômica) → gera → se falhar, devolve o crédito; cota por plano, teto diário global (env), 1 geração/10 s por barbeiro; QR do cliente: 1 simulação por WhatsApp, máx. 10/dia por barbearia; cache por hash (foto + estilo); imagens em resolução de celular.
4. LGPD: consentimento antes da foto; foto original apagada logo após gerar; imagem gerada expira em 30 dias salvo se salva no perfil; sempre existe caminho sem foto.
5. Cabelo crespo/cacheado: referência da mesma textura + instrução fixa + conferência automática + 1 nova tentativa grátis; rótulo "simulação".
6. Agendamento: sem dois clientes no mesmo horário — constraint de exclusão no banco.

**Stack:** Next.js (App Router, TS) na Netlify (não Vercel Hobby); Supabase (Auth, Postgres, Storage, Edge Functions, RLS em todas as tabelas); backup diário via GitHub Action + pg_dump; IA: Gemini 3.1 Flash (Lite) Image (reserva FLUX.1 Kontext Pro); MediaPipe Face Landmarker no navegador; Asaas p/ cobrança; WhatsApp via link wa.me; Resend (e-mail); Sentry.

**Entrega 1 — Demo (até ~10/12/2026):** login do barbeiro + cadastro da barbearia; catálogo "Fim de Ano" e "Cortes"; prova virtual; QR code por barbearia (`/b/[slug]/nevou`); painel do barbeiro; créditos; painel do dono.
**Entrega 2 — MVP (até 25/01/2027):** agenda, financeiro, assinatura Asaas etc.

**Planos:** Estilo 29,90/299 (30 provas) · Essencial 49,90/499 (30) · Pro 79,90/799 (100) · Pacote extra 19,90 (+50). Fundadores (10 primeiros): Essencial a 29,90.

**Fora do escopo:** app nas lojas, multi-barbeiro, estoque, comissões, nota fiscal, Instagram, marketplace.

**Primeira tarefa:** projeto Next.js + Supabase, tela de login e tela "Fim de Ano" com catálogo estático, publicar na Netlify. Depois, a rota de servidor da prova virtual com as travas de crédito.

## Design system no código (espelha o Figma "APP Barber")
- Tokens em `src/app/globals.css` (`@theme`): cores `bg/surface/surface-3/line/text/text-2/text-off/brand/brand-pressed/error*/ok*`, raios `sm 8 · md 12 · lg 16 · full` (campos = sm 8; **botões = md 12** — decisão do Miranda, difere do Figma; chips/filtros = full; botão voltar = círculo), escala tipográfica como utilitários (`text-display/h2/h3/h4/body/body-sm/caption/label/button`). **Não usar cores/tamanhos soltos**: usar os tokens.
- Fonte: Cabinet Grotesk (Fontshare, licença livre p/ uso comercial; baixada por `scripts/fonte-comercial.mjs` no `npm run dev`/`build`, fica em `src/fonts/fontshare/`, fora do Git) + Big Shoulders (display, Google). Os arquivos do pacote Befonts (licença pessoal) foram removidos do projeto em 02/12/2026.
- Componentes base: `src/components/Button.tsx` (primary/secondary/danger/ghost; estados default/hover/active/disabled/loading), `Field.tsx` (rótulo, validação ao vivo, ajuda, aria-live), `PageHeader.tsx`.
- Validações/máscaras em `src/lib/validate.ts` (rodam durante a digitação; o servidor sempre revalida).
- Grid 8 pt: p-2=8, p-4=16, p-6=24, p-8=32. Mobile-first, coluna máx. 430px; painel até 672px.
- Netlify: `netlify.toml` com `publish=".next"` e `@netlify/plugin-nextjs` (necessário).

## Ritmo de espaço (proximidade de Gestalt / Nielsen)
Escala 8 pt: **8** dentro do mesmo bloco (rótulo↔campo↔ajuda, itens de um card) · **16** entre itens relacionados (título↔filtros↔lista) · **24** entre campos de um formulário · **32** entre blocos · **40** entre seções da página. O que é do mesmo grupo fica junto; o que não é, mais longe.
Breakpoints: 320 (mínimo) · 360/390/430 (celulares) · 768 (tablet: tabela, 3 colunas) · 1024+ (computador, coluna máx. 1120px, 4 colunas). Formulários ficam sempre numa coluna de até 448px. Navegação: barra inferior no celular, topo no computador (`AppChrome`/`AppNav`).
Painel do dono: rota `/dono`, só para quem está em `platform_admins` (RPC `eh_dono`/`painel_dono`).

## Escala tipográfica (decisão do Miranda, base 8 pt)
12 caption/label · **14 nome em cartão (`text-card`)** · **16 texto/body e botões** · 20 h3 · **24 subtítulo de seção (h2)** · **32 título de página (h1)** · 40 display. Texto de apoio = 16px; nome do cartão = 14px.
## Preços por corte
Tabela `precos_estilos` (barbershop_id, style_id, preco). Cadastro rápido (`PrecosEditor`: "mesmo valor em todos" + ajuste por corte) e edição em `/precos`. A página do cliente (`barbearia_publica`) recebe todos os preços; o painel estima a receita por "Quero esse!" × preço do corte escolhido.
## Catálogo
O app só mostra estilos com foto em `public/catalogo` (lista gerada no build por `scripts/gerar-fotos.mjs`). Abas com número ímpar de fotos ganham um cartão "Novo estilo em breve" (nunca um buraco nem cartão largo). Cortes = degradê, social, buzz, raspado (zero); Fim de Ano = 6 quando chegarem reflexo-alinhado e nevou-topete. Selfie com IA só nos estilos com `selfie: true`.

## Login, painel e arte
- Login por e-mail com **código de 6 números** (e link, se o template do Supabase trouxer os dois). Foto de fundo opcional em `public/hero.jpg` (sem o arquivo, aparece o degradê de marca).
- Painel do barbeiro mostra o **QR na tela** (sem botão de baixar nem arte de display: a arte é feita pelo Miranda). O QR em PNG de cada barbearia é baixado no **painel do dono** (`/dono`, botão "Baixar PNG"), para usar na arte do display.
- Estilos que faltam foto: `reflexo-alinhado` e `nevou-topete` (Fim de Ano).

## Piloto (dez/2026): agenda + prova virtual
A agenda é a base e a prova virtual é o diferencial (decisão do Miranda em 01/12/2026). Navegação: **Agenda · Estilos · Painel · Serviços** (+ **Dono** para `platform_admins`). A página pública `/b/<slug>` leva à prova virtual (`/b/<slug>/nevou`), e o resultado da prova tem "Agendar horário". O QR continua apontando para `/b/<slug>/nevou`.
A prova virtual precisa de `GEMINI_API_KEY` no servidor (no Worker: `npx wrangler secret put GEMINI_API_KEY`). Até 01/12 nenhuma geração tinha dado certo no banco (3 tentativas, todas com falha): testar a chave e o modelo antes de levar às barbearias.

## Regras de UI (refino de 1º/12/2026)
- **Botões**: todos com a mesma altura, **40px** (área de toque real de 48px por pseudo-elemento). Preenchidos em peso 600; botão de texto (`variant="ghost"`) = sublinhado, peso 500, cor de texto. `size` é ignorado.
- **Hierarquia de peso**: h1 32/700 · h2 24/600 · h3 20/600 · h4 e nome de card 14–16/600 · descrição 16/400 em `text-2` · metadado 12/400 em `text-3`. Rótulo de campo 14/600 em `text`.
- **Cor de marca (caramelo) só em ação ou atenção**: botão principal, seleção ativa (borda/aba/nav), selos de etapa, número-chave. Informação (horário, status, preço, nomes) usa a paleta neutra: `text`, `text-2`, `text-3`, `surface-1/3/4`. Status: confirmado = verde discreto, cancelado = cinza.
- **Estado selecionado (decisão do Miranda, 02/12)**: qualquer escolha (pílula, cartão, dia, horário, formato de rosto, serviço, aba) usa o utilitário `selecionado` (`globals.css`): **caramelo cheio + borda `brand-pressed` + texto escuro (`bg`)**, igual ao Figma. Dentro de um item selecionado, textos usam `text-bg` (não `text-2`). Não selecionado = `surface` com borda `line`. Não criar outro visual de seleção. Exceção: barra de navegação inferior mantém ícone+rótulo caramelo (Figma).
- **Menu (3 itens)**: Agenda · Estilos · Configurações (+ Dono só para o dono). O antigo Painel vive em Estilos > Resultados (`/fim-de-ano?vista=resultados`); `/painel` redireciona para lá.
- **Configurações (sem sanfona)**: tudo visível e com salvamento automático (estado "Salvo ✓" na linha). Expediente = 7 dias com chave liga/desliga + horários; "Usar seg–sáb, 09:00 às 19:00" em 1 toque (`agenda_set_week`, atômico). Serviços = linhas editáveis (nome, duração, preço, disponível) + modelos de 1 toque. Catálogo único: `agenda_services` tem `price` e `style_id`; a unificação com `precos_estilos`/`barbearia_publica` (demo, fora do Git) ainda falta.
- `liberar_pendentes` não é mais chamável por anon/authenticated: roda dentro de `iniciar_geracao` e `iniciar_geracao_qr` (migration 20261201000300).

## Agenda (telas 01–03 do Figma "UI Final", node 3:416)
- `/agenda`: cabeçalho (loja + "Hoje, 29 abril | terça-feira"), faixa da semana Dom–Sáb, seletor **Hoje | Mês**, lista por hora com cartão do cliente ou tracejado "+ Adicionar horário", botão + flutuante. `?vista=mes` = calendário mensal (Seg–Dom, como no Figma): pontos verde = marcado, laranja = passou e falta dar baixa, dia sem expediente riscado.
- `/agenda/[id]` (tela 03): cliente, data/horário/serviço/valor, observações (salva ao sair do campo), **Marcar como concluído** (só depois do início), **Cancelar** (só futuro), **Não compareceu** (só depois do início), "Remarcar ou editar" em `/agenda/[id]/editar`. Cliente sem foto: iniciais.
- Status: Confirmado (futuro) · **Pendente** (passou e falta dar baixa) · Concluído · Não compareceu · Cancelado. Não existe aprovação de reserva.
- RPCs do dono (migration 20261201000400): `agenda_owner_book` (qualquer horário, WhatsApp opcional), `agenda_owner_update` (remarcar/trocar serviço/editar), `agenda_owner_set_status`. A trava de dois clientes no mesmo horário continua sendo a constraint de exclusão. `agenda_bookings.price` congela o valor na reserva.
- Tela 04 (`/agenda/[id]/cliente`): perfil montado só pelas reservas (cliente = mesmo WhatsApp): visitas, total gasto, frequência, corte favorito, histórico, "Agendar novamente" (`/agenda/nova?de=<id>` traz nome, WhatsApp e serviço). Sem foto: iniciais.
- Tela 00 (`/`): boas-vindas (logado vai para `/agenda`), com `/termos` e `/privacidade` (rascunho em linguagem simples, **revisar com advogado**). Foto de fundo opcional `public/hero.jpg`.
- Sugestão por rosto para o barbeiro (`/fim-de-ano/rosto`, telas 06→07→08): escolher o formato (6 cartões) + comprimento, ou **analisar pela câmera** (MediaPipe Face Landmarker, tudo no aparelho, nada gravado ou enviado). `src/lib/rosto.ts` mede o rosto e estima o formato; os limiares são ponto de partida (testar com clientes reais) e o barbeiro sempre confirma/troca. O modelo `public/mediapipe/face_landmarker.task` está no Git; os `.wasm` são copiados do npm por `scripts/copiar-mediapipe.mjs` (predev/prebuild).
- Catálogo único: serviço pode ter `style_id` (Configurações > "Estilo da prova virtual"). O preço do serviço ligado ao estilo vale mais que `precos_estilos` (Estilos, prova virtual do cliente e sugestão por rosto). Vindo da prova virtual, `/b/<slug>?estilo=<id>` já seleciona o serviço.
- A agenda mostra "Falta pouco para receber agendamentos" enquanto não houver serviço ativo e expediente.
- Ainda fora: menu de 5 itens (Clientes, Portfólio — decisão: manter 3), sino de notificações, tela de Portfólio (não existe no Figma).

## Velocidade (regra de arquitetura)
- O banco está em **us-west-2 (Oregon)**: cada ida ao banco custa ~200 ms vindo do Brasil. Por isso: **login conferido localmente** (`getClaims`, chaves assimétricas) em `proxy.ts` e em `sessao()`/`ownShop()` (`src/lib/supabase/server.ts`, `agenda-server.ts`, 1x por requisição via `cache`); **consultas da página em paralelo** (o RLS já limita às linhas do dono, não precisa de `.eq("shop_id")`); checagem de "dono" não bloqueia a tela (`AppNavComDono`); **salvamentos das Configurações direto do navegador** (`src/lib/agenda-client.ts`, RLS + constraints), não por server action.
- Testar velocidade só com `npm run build` + `npm run start` (o `npm run dev` compila cada tela na hora e engana).
- Para ficar realmente rápido: mover o Supabase para **sa-east-1 (São Paulo)** antes do lançamento (projeto novo + migrations + dados; decisão do Miranda).

## Marca
`src/components/Logo.tsx` (`Logo` = **navalha de barbeiro solta (sem quadrado)** ao lado de "NAVAJA" em Big Shoulders caixa alta espaçado; `Marca` = só a navalha). Ícone `razor` de Game-icons.net (CC BY 3.0): crédito obrigatório, já está em `/termos`; não remover. No ícone do app (`public/icon.svg`, PNGs) a navalha fica num quadrado escuro porque o celular exige fundo. Mesma marca no topo do app, boas-vindas e login; ícones do app em `public/icon.svg` e `icon-192/512.png` (gerados da mesma marca). Fundo das telas de entrada: `public/hero.jpg` + `FUNDO_HERO` (`src/lib/marca.ts`).
- Escolha do serviço (`ServicePicker`): até 6 serviços = cartões (nome, tempo e valor, 1 toque); mais que isso = menu suspenso.

## Banco: esquema 100% no Git + mover para São Paulo
`supabase/novo-projeto/` reproduz o banco inteiro a partir do Git (base da prova virtual + migrations da agenda + permissões). `schema-completo.sql` é gerado por `node scripts/montar-novo-projeto.mjs` (o teste `tests/novo-projeto.test.mjs` falha se estiver desatualizado) e foi conferido idêntico ao banco real (`impressao-digital.sql`). Passo a passo da mudança para sa-east-1 em `supabase/novo-projeto/LEIA-ME.md`. Toda migration nova da agenda deve entrar na lista `ORDEM` de `scripts/montar-novo-projeto.mjs`.

## Componentes de escolha (escala)
- **Ícones**: todos de uma biblioteca só (Tabler Icons, MIT; `src/components/Icons.tsx`) para ter a mesma grade e traço. Navegação inferior: colunas de largura igual, ícone 24 e rótulo no mesmo eixo.
- **Serviço (`ServicePicker`)**: ≤6 cartões em 2 colunas; 7–8 lista em linhas com rolagem e resumo "Selecionado"; ≥9 também busca. Selecionado = borda caramelo + check + texto em contraste máximo. Cada seletor usa nome de rádio único (`useId`).
- **Configurações > Serviços**: sanfona (um aberto por vez, só o primeiro começa aberto); fechada mostra a pista (nome, tempo, preço, "Escondido"); busca a partir de 9 serviços.
- **Agendamento do cliente (`/b/<slug>`)**: faixa de 14 dias (1 toque) + "Outra data" (até 60 dias); horários em grade de 4 colunas iguais, agrupados em Manhã/Tarde/Noite. Faixa de dias: pílulas 44×72, **alinhada à grade (scroll-padding 16 px)**, vaza só à direita, pontinhos de página (aria-hidden) e setas só no computador. `fieldset` com rolagem lateral precisa de `min-w-0`.

## Botão de arrastar (tela 0)
`src/components/SwipeButton.tsx` + `Entrar.tsx`: bola com tesoura que corre para a direita (Figma). 85% do caminho confirma; soltar antes volta; toque sem arrastar mostra a dica; Enter/Espaço confirmam (acessibilidade). Usado em "Criar minha conta" na tela de boas-vindas (leva ao login).

## Conta e PWA
Acesso sem senha (e-mail + código de 6 números): o código **cria a conta na primeira vez e entra nas seguintes** (`/login?modo=criar|entrar` muda só os textos). Instalado como PWA, a sessão fica no aparelho (cookie de longa duração do Supabase) e o app abre direto na agenda (`start_url=/agenda`; a boas-vindas só aparece deslogado). No iPhone o PWA instalado tem armazenamento separado do Safari: a pessoa entra de novo dentro do app, por isso o **código** (e não link) é o caminho certo.

## Marca em todas as telas
O mesmo `Logo` (navalha + NAVAJA) aparece: no topo do app logado (`AppChrome`), boas-vindas, login, cadastro da barbearia, termos/privacidade, 404 e erro; nas **páginas públicas do cliente** (`/b/*`, `/reserva`) vai no rodapé "Agenda feita com" (`RodapeMarca`, via `layout.tsx` de cada segmento) porque ali o destaque é o nome da barbearia. Nova tela com espaço para logo = usar `Logo`, nunca texto solto.
## Catálogo: cortes novos (fotos pendentes)
`topete`, `undercut`, `americano` e `moicano` já existem em `src/lib/catalog.ts` e nas sugestões por rosto, mas só aparecem no app quando houver `public/catalogo/<id>.jpg` (1080×1080). Faltam também `reflexo-alinhado` e `nevou-topete`.

## Reserva do cliente e dar baixa (fluxo)
- Cliente não tem conta: o **link privado da reserva** (`/reserva#<token>`, token só no hash) é o acesso dele para ver e cancelar. O app também guarda o token **no aparelho** (`src/lib/minhas-reservas.ts`) e `/b/<slug>` mostra "Seu horário marcado" (`MinhaReserva`) com "Ver ou cancelar". Depois de cancelar, a tela oferece "Avisar a barbearia pelo WhatsApp". O barbeiro não recebe notificação: vê o horário cancelado apagado/riscado na lista do dia.
- Dar baixa: cartão que já passou (Pendente) mostra **Veio / Faltou** na própria lista (`baixa-rapida.tsx`, 1 toque). Editar, remarcar e cancelar ficam na tela do agendamento (`/agenda/[id]`).
- Pendente de decisão: janela de cancelamento (hoje o cliente cancela até o horário começar) e aviso automático ao barbeiro (push do PWA).

## Regras novas (02/12)
- **Cancelamento do cliente**: só até **2 horas antes** (`agenda_cancel`, migration 20261202000100; UI em `podeCancelar`). Dentro do prazo, "Falar com a barbearia" (WhatsApp). O barbeiro cancela a qualquer momento.
- **Aviso ao cliente**: quando o barbeiro cancela ou remarca, a tela do agendamento oferece "Avisar no WhatsApp" com a mensagem pronta (não há aviso automático ainda).
- **Mês**: tocar num dia mostra a lista de clientes do dia embaixo do calendário (sem trocar de tela), com "Abrir o dia" e "Adicionar".
- Checklist de lançamento em `docs/lancamento-mvp.md`.

## Cores de feedback (refino de 02/12)
- Sobre superfície verde de sucesso, a ação usa **`variant="success"`** (verde cheio + texto escuro, 7,6:1). Confirmação destrutiva usa o painel inteiro vermelho (`ConfirmarCancelamento`): título/texto brancos, **`dangerSolid`** ("Sim, cancelar", 4,8:1) e **`dangerOutline`** ("Manter", 17:1). Nunca usar cinza (`secondary`) dentro de painel verde ou vermelho. Tokens: `ok`, `ok-pressed`, `error`, `error-strong`, `error-pressed`.

## Refino de 02/12 (tarde)
- **Cadastro da barbearia** (`/barbearia/nova`) em 4 etapas com bolinhas numeradas (Barbearia · Serviços · Horários · Foto; último botão "Entrar na Navaja"), todas as etapas no mesmo formulário (só escondidas) e tudo já preenchido (Seg–Sáb 09:00–19:00; Corte 45/Barba 35/Corte + barba 70). Vai num campo oculto `pre` (JSON); `criarBarbearia` cria a barbearia e depois grava expediente (`agenda_set_week`) e serviços; se essa parte falhar, a barbearia já existe e a pessoa ajusta em Configurações. **Foto opcional** (barbeiro, fachada ou logo — a pessoa escolhe): `FotoBarbearia.tsx` reduz no aparelho (quadrada, 512 px, JPEG) e envia para o bucket público `barbearia` (`<id do usuário>/foto.jpg`, até 1 MB; migration 20261202000200, já aplicada no banco real). Aparece no cadastro, em Configurações > Foto e no topo de `/b/<slug>`; grava em `barbershops.logo_url`.
- **Sem foto/iniciais de cliente** em nenhuma tela (cliente não tem de onde puxar foto): só o nome. `Avatar` foi removido.
- **Edição rápida estilo Google Agenda** (`AgendamentoSheet.tsx`): tocar num horário na lista do dia ou do mês abre um painel (sobe do rodapé no celular, centralizado no computador) com lápis (remarcar/editar), WhatsApp, lixeira (cancelar, com confirmação vermelha) e "Abrir agendamento". Na tela do agendamento, o cartão do cliente inteiro leva ao perfil e um **lápis pequeno** ao lado abre o mesmo painel (`LapisEditar`). Embaixo ficam só **Marcar como concluído · Cancelar · Não compareceu**.
- **"Sair" saiu do topo**: fica no fim de Configurações ("Conta", com o e-mail). Logo do topo (26).
- Painel verde "Pronto" em Configurações: **Copiar link** (`success`, verde cheio) e **Ver página** (`successOutline`) lado a lado.
- E-mail do código (Supabase): **Email OTP length = 6** (o padrão do projeto vinha 8); SMTP do Gmail com senha de app.
- Botão verde de painel verde com ícone/texto brancos = `successSolid` (`ok-strong` #2f7d58, 5:1); segunda ação = `successOutline` (contorno verde + fundo verde bem leve, texto branco).
- **Cadastro em 4 etapas (revisado)**: botão voltar = `BotaoVoltar` (círculo com seta, o mesmo do `PageHeader`) acima do título; botão de ação **fixo no pé da tela, de ponta a ponta**; horários **dia a dia** (padrão seg–sex 09–19, sáb 09–14, dom fechado); serviços com caixa de seleção própria (check escuro, `text-bg`, sobre caramelo) e lixeira para remover; etapa da foto = círculo grande tocável (o texto "Escolher foto" aparece ao tocar/passar o mouse). O rascunho fica em `sessionStorage` (`navaja:cadastro`). **Cuidado**: os botões "Continuar" e "Entrar na Navaja" têm `key` diferente de propósito; sem isso o React reaproveita o `<button>` e o clique de "Continuar" enviava o formulário.
- **Agenda do dia sem botões Veio/Faltou**: tocar no horário abre o painel (`AgendamentoSheet`), que já traz editar, WhatsApp, cancelar, perfil e, depois do início, **Veio / Faltou**. As ações do painel são otimistas: ele fecha na hora e o banco responde em segundo plano (erro vira aviso).
- Velocidade: o que ainda pesa é a ida ao banco em us-west-2 (~200 ms); mover o Supabase para São Paulo é o maior ganho que falta.
- **Depois de editar/cancelar/dar baixa, volta para a agenda do dia** (não para a tela do agendamento). Remarcar ou cancelar com WhatsApp cadastrado mostra na agenda o painel verde `AvisoCliente` (`?aviso=alterado|cancelado&id=`) com "Avisar <nome>" e "Agora não". O banco só cancela horário **futuro** (`agenda_owner_cancel`): a lixeira do painel só aparece antes do início; horário que já passou só aceita Veio / Faltou.
- Foto: o envio usa `upsert`, que exige também política de **leitura** no Storage (migration 20261202000300). Em Configurações a foto é um círculo de 112 px com ícone de 48.

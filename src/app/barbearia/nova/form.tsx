"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Button, Spinner } from "@/components/Button";
import { Field } from "@/components/Field";
import { BotaoVoltar } from "@/components/BotaoVoltar";
import { FotoBarbearia } from "@/components/FotoBarbearia";
import { IconCheck, IconLixeira } from "@/components/Icons";
import { Logo } from "@/components/Logo";
import { createClient } from "@/lib/supabase/client";
import {
  limparSlug, mascaraTelefone, slugify,
  validarNome, validarSlugFormato, validarTelefone, type Estado,
} from "@/lib/validate";
import { parsePrice, weekdays } from "@/lib/agenda";
import { criarBarbearia } from "./actions";

// Valores que já vêm prontos: dá para passar pelas etapas só tocando em "Continuar" e ajustar depois em Configurações.
const MODELOS = [
  { name: "Corte", minutes: 45, price: "45" },
  { name: "Barba", minutes: 30, price: "35" },
  { name: "Corte + barba", minutes: 75, price: "70" },
];
const ORDEM_DIAS = [1, 2, 3, 4, 5, 6, 0];
const DURACOES = [15, 20, 30, 40, 45, 60, 75, 90, 120];
const MAX_SERVICOS = 8;
const RASCUNHO = "navaja:cadastro";

type Servico = { name: string; minutes: number; price: string; on: boolean };
type Dia = { on: boolean; abre: string; fecha: string };
// Seg–Sex 09–19, sábado 09–14, domingo fechado: o expediente mais comum. Cada dia pode mudar.
const DIAS_INICIAIS: Dia[] = [0, 1, 2, 3, 4, 5, 6].map(d => d === 0 ? { on: false, abre: "09:00", fecha: "19:00" } : d === 6 ? { on: true, abre: "09:00", fecha: "14:00" } : { on: true, abre: "09:00", fecha: "19:00" });

const ETAPAS = [
  { nome: "Barbearia", titulo: "Sua barbearia", ajuda: "Crie o link que seus clientes vão usar para agendar." },
  { nome: "Serviços", titulo: "Seus serviços", ajuda: "O que você faz e quanto cobra. Já deixamos o mais comum, é só ajustar." },
  { nome: "Horários", titulo: "Horário de atendimento", ajuda: "Quais dias e quais horários você atende." },
  { nome: "Foto", titulo: "Suba uma foto da sua barbearia", ajuda: "" },
] as const;

function Caixa({ marcada, onChange, children }: { marcada: boolean; onChange: (v: boolean) => void; children: React.ReactNode }) {
  return (
    <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-card font-semibold">
      <input type="checkbox" className="peer sr-only" checked={marcada} onChange={e => onChange(e.target.checked)} />
      <span aria-hidden className="flex size-[18px] shrink-0 items-center justify-center rounded-[5px] border border-line bg-surface-3 text-bg transition peer-checked:border-brand-pressed peer-checked:bg-brand peer-focus-visible:ring-2 peer-focus-visible:ring-brand [&>svg]:opacity-0 peer-checked:[&>svg]:opacity-100">
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2.2 6.3l2.4 2.4 5.2-5.4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </span>
      <span className="truncate">{children}</span>
    </label>
  );
}

function Chave({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
    className={"relative flex h-6 w-11 shrink-0 items-center rounded-full border px-0.5 transition-colors before:absolute before:-inset-3 before:content-[''] " + (on ? "border-brand-pressed bg-brand" : "border-line bg-surface-3")}>
    <span aria-hidden className={"block size-[18px] rounded-full transition-transform duration-150 " + (on ? "translate-x-5 bg-bg" : "translate-x-0 bg-text-3")} />
  </button>;
}

// Etapas em bolinhas numeradas: feita = check, atual = caramelo cheio, falta = contorno neutro.
function Etapas({ atual }: { atual: number }) {
  return (
    <nav aria-label="Etapas do cadastro" className="flex flex-col gap-4">
      <ol className="flex items-center">
        {ETAPAS.map((e, i) => {
          const feita = i < atual, ativa = i === atual;
          return (
            <li key={e.nome} className={`flex items-center ${i < ETAPAS.length - 1 ? "flex-1" : ""}`} aria-current={ativa ? "step" : undefined}>
              <span className={`grid size-8 shrink-0 place-items-center rounded-full border text-card font-semibold leading-none ${
                ativa ? "border-brand-pressed bg-brand text-bg" : feita ? "border-brand-pressed bg-surface text-brand" : "border-line bg-surface text-text-3"
              }`}>
                {feita ? <IconCheck /> : <span aria-hidden className="block tabular-nums">{i + 1}</span>}
              </span>
              <span className="sr-only">{`Etapa ${i + 1}: ${e.nome}${feita ? ", concluída" : ativa ? ", atual" : ""}`}</span>
              {i < ETAPAS.length - 1 && <span aria-hidden className={`mx-2 h-px flex-1 ${feita ? "bg-brand-pressed" : "bg-line"}`} />}
            </li>
          );
        })}
      </ol>
      <p className="text-caption text-text-3" aria-hidden>Etapa {atual + 1} de {ETAPAS.length} · {ETAPAS[atual].nome}</p>
    </nav>
  );
}

export default function FormBarbearia() {
  const [state, action, pending] = useActionState(criarBarbearia, {});
  const [etapa, setEtapa] = useState(0);
  const titulo = useRef<HTMLHeadingElement>(null);
  const primeira = useRef(true);

  // Etapa 1
  const [nome, setNome] = useState("");
  const [slug, setSlug] = useState("");
  const [slugManual, setSlugManual] = useState(false); // se a pessoa editou, paramos de sincronizar
  const [wpp, setWpp] = useState("");
  const [disp, setDisp] = useState<"idle" | "checando" | "livre" | "ocupado" | "falhou">("idle");
  const reqId = useRef(0);
  // Etapa 2
  const [servicos, setServicos] = useState<Servico[]>(MODELOS.map(m => ({ ...m, on: true })));
  // Etapa 3
  const [dias, setDias] = useState<Dia[]>(DIAS_INICIAIS); // índice = dia da semana (0 = domingo)
  // Etapa 4
  const [foto, setFoto] = useState<string | null>(null);

  const alterar = (i: number, parte: Partial<Servico>) => setServicos(l => l.map((s, k) => k === i ? { ...s, ...parte } : s));
  const alterarDia = (d: number, parte: Partial<Dia>) => setDias(l => l.map((x, k) => k === d ? { ...x, ...parte } : x));

  // Nome -> endereço do link (automático até a pessoa mexer no endereço)
  function aoDigitarNome(v: string) {
    setNome(v);
    if (!slugManual) setSlug(slugify(v));
  }

  // Disponibilidade do endereço, com espera de 400 ms depois de parar de digitar
  const formatoSlug = validarSlugFormato(slug);
  useEffect(() => {
    if (formatoSlug.nivel !== "ok") return;
    const id = ++reqId.current;
    const t = setTimeout(async () => {
      setDisp("checando");
      const { data, error } = await createClient().rpc("agenda_catalog", { p_slug: slug });
      if (id !== reqId.current) return; // chegou resposta velha
      if (error) return setDisp("falhou");
      setDisp(data && data.length > 0 ? "ocupado" : "livre");
    }, 400);
    return () => clearTimeout(t);
  }, [slug, formatoSlug.nivel]);

  // Rascunho no aparelho: se a tela recarregar ou a pessoa sair sem querer, nada se perde.
  const restaurado = useRef(false);
  useEffect(() => {
    try {
      const r = JSON.parse(sessionStorage.getItem(RASCUNHO) ?? "null");
      if (r) {
        /* eslint-disable react-hooks/set-state-in-effect */
        if (typeof r.nome === "string") setNome(r.nome);
        if (typeof r.slug === "string") setSlug(r.slug);
        if (typeof r.slugManual === "boolean") setSlugManual(r.slugManual);
        if (typeof r.wpp === "string") setWpp(r.wpp);
        if (Array.isArray(r.servicos) && r.servicos.length <= MAX_SERVICOS) setServicos(r.servicos);
        if (Array.isArray(r.dias) && r.dias.length === 7) setDias(r.dias);
        if (typeof r.foto === "string") setFoto(r.foto);
        if (Number.isInteger(r.etapa) && r.etapa >= 0 && r.etapa < ETAPAS.length) setEtapa(r.etapa);
        /* eslint-enable react-hooks/set-state-in-effect */
      }
    } catch { /* sem rascunho: segue do começo */ }
    restaurado.current = true;
  }, []);
  useEffect(() => {
    if (!restaurado.current) return;
    try { sessionStorage.setItem(RASCUNHO, JSON.stringify({ etapa, nome, slug, slugManual, wpp, servicos, dias, foto })); } catch { /* sem armazenamento: tudo bem */ }
  }, [etapa, nome, slug, slugManual, wpp, servicos, dias, foto]);

  // Ao trocar de etapa: volta ao topo e leva o foco para o título (leitor de tela anuncia a etapa).
  useEffect(() => {
    if (primeira.current) { primeira.current = false; return; }
    window.scrollTo({ top: 0 });
    titulo.current?.focus();
  }, [etapa]);

  const vNome = validarNome(nome);
  const vWpp = validarTelefone(wpp);

  let vSlug: Estado = formatoSlug;
  if (formatoSlug.nivel === "ok") {
    vSlug =
      disp === "checando" || disp === "idle"
        ? { nivel: "dica", msg: "Verificando se está disponível…" }
        : disp === "falhou"
          ? { nivel: "dica", msg: "Não deu para verificar agora. Confirmamos ao criar." }
          : disp === "ocupado"
          ? { nivel: "erro", msg: "Esse endereço já está em uso. Tente outro, como " + slug + "-sp" }
          : { nivel: "ok", msg: "Disponível!" };
  }

  const ok1 = vNome.nivel === "ok" && vWpp.nivel === "ok" && formatoSlug.nivel === "ok" && disp !== "ocupado";
  const faltando1 = [
    vNome.nivel !== "ok" && "o nome",
    formatoSlug.nivel !== "ok" && "o endereço do link",
    vWpp.nivel !== "ok" && "o WhatsApp",
  ].filter(Boolean) as string[];
  const ok2 = servicos.every(s => !s.on || (parsePrice(s.price) !== undefined && s.name.trim().length >= 2));
  const ok3 = dias.every(d => !d.on || (d.abre && d.fecha && d.fecha > d.abre));
  const podeAvancar = [ok1, ok2, ok3, true][etapa];

  const pre = JSON.stringify({
    horarios: dias.flatMap((d, weekday) => d.on ? [{ weekday, opens: d.abre, closes: d.fecha }] : []),
    servicos: servicos.filter(s => s.on).map(s => ({ name: s.name.trim(), minutes: s.minutes, price: parsePrice(s.price) ?? null })),
  });

  // Enter nas primeiras etapas avança; só a última cria a barbearia.
  function aoEnviar(e: React.FormEvent<HTMLFormElement>) {
    if (etapa < ETAPAS.length - 1) {
      e.preventDefault();
      if (podeAvancar) setEtapa(etapa + 1);
    }
  }

  const ultima = etapa === ETAPAS.length - 1;
  // As etapas ficam todas no formulário (só escondidas), para que tudo vá junto no envio final.
  return (
    <main className="mx-auto flex w-full max-w-[448px] flex-1 flex-col gap-6 px-4 pt-8">
      <Logo />
      <Etapas atual={etapa} />

      <form action={action} onSubmit={aoEnviar} onSubmitCapture={() => { if (ultima) try { sessionStorage.removeItem(RASCUNHO); } catch { /* ok */ } }}
        noValidate className="flex flex-1 flex-col gap-8">
        <input type="hidden" name="pre" value={pre} />
        <input type="hidden" name="foto" value={foto ?? ""} />

        <div className="flex flex-col gap-4">
          {etapa > 0 && <BotaoVoltar onClick={() => setEtapa(etapa - 1)} disabled={pending} />}
          <div className="flex flex-col gap-2">
            <h1 ref={titulo} tabIndex={-1} className="text-h1 outline-none">
              {ETAPAS[etapa].titulo}{ultima && <span className="ml-2 inline-block whitespace-nowrap text-body font-normal text-text-3">(opcional)</span>}
            </h1>
            {ETAPAS[etapa].ajuda && <p className="text-body text-text-2">{ETAPAS[etapa].ajuda}</p>}
          </div>
        </div>

        {/* Etapa 1 — barbearia */}
        <div hidden={etapa !== 0} className="flex flex-col gap-6">
          <Field id="name" name="name" label="Nome da barbearia" placeholder="Barbearia do Zé" autoComplete="organization"
            maxLength={80} value={nome} onChange={aoDigitarNome} estado={vNome} />
          <Field id="slug" name="slug" label="Endereço do seu link" placeholder="barbearia-do-ze" autoCapitalize="none"
            autoCorrect="off" spellCheck={false} value={slug} estado={vSlug}
            prefixo="/b/"
            sufixo={disp === "checando" && formatoSlug.nivel === "ok" ? <Spinner /> : undefined}
            ajuda={slug ? `Seu link de agendamento termina em /b/${slug}` : "Criamos a partir do nome. Você pode editar."}
            onChange={(v) => { setSlugManual(true); setDisp("idle"); setSlug(limparSlug(v)); }} />
          <Field id="whatsapp" name="whatsapp" label="Seu WhatsApp" type="tel" inputMode="tel" autoComplete="tel-national"
            placeholder="(17) 99999-8888" value={wpp} onChange={(v) => setWpp(mascaraTelefone(v))} estado={vWpp}
            ajuda="Os clientes podem falar com a barbearia por esse número." />
        </div>

        {/* Etapa 2 — serviços */}
        <fieldset hidden={etapa !== 1} className="flex min-w-0 flex-col gap-4">
          <legend className="sr-only">Serviços e valores</legend>
          <ul className="flex flex-col gap-2">
            {servicos.map((s, i) => <li key={i} className={`flex flex-col gap-4 rounded-md border border-line bg-surface-1 p-4 ${s.on ? "" : "opacity-60"}`}>
              <div className="flex items-center gap-2">
                <Caixa marcada={s.on} onChange={v => alterar(i, { on: v })}>{s.name.trim() || "Novo serviço"}</Caixa>
                <button type="button" aria-label={`Remover ${s.name.trim() || "serviço"}`} title="Remover"
                  onClick={() => setServicos(l => l.filter((_, k) => k !== i))}
                  className="relative flex size-8 shrink-0 items-center justify-center rounded-full text-text-3 transition before:absolute before:-inset-2 hover:bg-surface-3 hover:text-error active:scale-95">
                  <IconLixeira />
                </button>
              </div>
              {s.on && <div className="grid grid-cols-2 gap-2">
                <label className="agenda-label col-span-2">Nome<input className="agenda-input min-w-0" value={s.name} maxLength={80} placeholder="Ex.: Pezinho" onChange={e => alterar(i, { name: e.target.value })} /></label>
                <label className="agenda-label">Valor (R$)<input className="agenda-input min-w-0" inputMode="decimal" value={s.price} onChange={e => alterar(i, { price: e.target.value })} /></label>
                <label className="agenda-label">Duração
                  <select className="agenda-input min-w-0" value={s.minutes} onChange={e => alterar(i, { minutes: Number(e.target.value) })}>
                    {DURACOES.map(m => <option key={m} value={m}>{m} min</option>)}
                  </select>
                </label>
              </div>}
            </li>)}
          </ul>
          {servicos.length < MAX_SERVICOS && <Button type="button" variant="secondary" className="w-full"
            onClick={() => setServicos(l => [...l, { name: "", minutes: 30, price: "", on: true }])}>+ Adicionar outro serviço</Button>}
          {!ok2 && <p role="alert" className="text-caption text-error">Confira o nome (2 letras ou mais) e o valor dos serviços marcados.</p>}
          <p className="text-center text-caption text-text-3">Você pode mudar tudo isso depois em Configurações.</p>
        </fieldset>

        {/* Etapa 3 — horários, dia a dia */}
        <fieldset hidden={etapa !== 2} className="flex min-w-0 flex-col gap-4">
          <legend className="sr-only">Dias e horários de atendimento</legend>
          <ul className="flex flex-col gap-2">
            {ORDEM_DIAS.map(d => { const x = dias[d]; return <li key={d} className="flex flex-col gap-4 rounded-md border border-line bg-surface-1 p-4">
              <div className="flex min-h-6 items-center gap-4">
                <Chave on={x.on} label={`${weekdays[d]}: ${x.on ? "aberto" : "fechado"}`} onChange={v => alterarDia(d, { on: v })} />
                <span className="flex-1 text-card font-semibold">{weekdays[d]}</span>
                {!x.on && <span className="text-caption text-text-3">Fechado</span>}
              </div>
              {x.on && <div className="grid grid-cols-2 gap-2">
                <label className="agenda-label">Abre<input className="agenda-input min-w-0" type="time" value={x.abre} onChange={e => alterarDia(d, { abre: e.target.value })} /></label>
                <label className="agenda-label">Fecha<input className="agenda-input min-w-0" type="time" value={x.fecha} onChange={e => alterarDia(d, { fecha: e.target.value })} /></label>
              </div>}
            </li>; })}
          </ul>
          <Button type="button" variant="ghost" className="self-center"
            onClick={() => setDias(l => l.map(x => x.on ? { ...x, abre: l[1].abre, fecha: l[1].fecha } : x))}>Usar o horário de segunda em todos os dias abertos</Button>
          {!ok3 && <p role="alert" className="text-caption text-error">Em cada dia aberto, feche depois de abrir.</p>}
        </fieldset>

        {/* Etapa 4 — foto */}
        <div hidden={etapa !== 3} className="flex flex-1 flex-col items-center justify-center py-4">
          <FotoBarbearia grande inicial={foto} onMudar={setFoto} />
        </div>

        {state.erro && (
          <p role="alert" className="rounded-sm border border-error-line bg-error-bg p-4 text-body-sm text-error">{state.erro}</p>
        )}

        {/* Botão fixo no pé da tela, de ponta a ponta: sempre ao alcance do dedo, mesmo com o teclado ou a lista abertos. */}
        <div className="sticky bottom-0 z-10 -mx-4 mt-auto flex flex-col gap-2 border-t border-line bg-bg/95 px-4 pb-[calc(16px+env(safe-area-inset-bottom))] pt-4 backdrop-blur">
          {etapa === 0 && !ok1 && faltando1.length > 0 && (
            <p className="text-center text-caption text-text-2">Falta preencher: {faltando1.join(", ")}.</p>
          )}
          {/* key diferente: sem ela o React reaproveita o mesmo <button> e o clique de "Continuar" já enviava o formulário. */}
          {ultima
            ? <Button key="entrar" type="submit" loading={pending} className="w-full">Entrar na Navaja</Button>
            : <Button key="continuar" type="button" disabled={!podeAvancar} onClick={() => setEtapa(etapa + 1)} className="w-full">Continuar</Button>}
        </div>
      </form>
    </main>
  );
}

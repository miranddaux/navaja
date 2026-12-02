"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Button, Spinner } from "@/components/Button";
import { Field } from "@/components/Field";
import { FotoBarbearia } from "@/components/FotoBarbearia";
import { IconCheck } from "@/components/Icons";
import { Logo } from "@/components/Logo";
import { createClient } from "@/lib/supabase/client";
import {
  limparSlug, mascaraTelefone, slugify,
  validarNome, validarSlugFormato, validarTelefone, type Estado,
} from "@/lib/validate";
import { DEFAULT_CLOSES, DEFAULT_OPENS, parsePrice, weekdays } from "@/lib/agenda";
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

type Servico = { name: string; minutes: number; price: string; on: boolean };

const ETAPAS = [
  { nome: "Barbearia", titulo: "Sua barbearia", ajuda: "Crie o link que seus clientes vão usar para agendar." },
  { nome: "Serviços", titulo: "Seus serviços", ajuda: "O que você faz e quanto cobra. Já deixamos o mais comum, é só ajustar." },
  { nome: "Horários", titulo: "Horário de atendimento", ajuda: "Quais dias e a que horas você abre. Os clientes só veem esses horários." },
  { nome: "Foto", titulo: "Sua foto", ajuda: "Opcional. Pode ser você, a barbearia ou o logo. Aparece na página do cliente." },
] as const;

// Etapas em bolinhas numeradas: feita = check, atual = caramelo cheio, falta = contorno neutro.
function Etapas({ atual }: { atual: number }) {
  return (
    <nav aria-label="Etapas do cadastro" className="flex flex-col gap-4">
      <ol className="flex items-center">
        {ETAPAS.map((e, i) => {
          const feita = i < atual, ativa = i === atual;
          return (
            <li key={e.nome} className={`flex items-center ${i < ETAPAS.length - 1 ? "flex-1" : ""}`} aria-current={ativa ? "step" : undefined}>
              <span className={`flex size-8 shrink-0 items-center justify-center rounded-full border text-card font-semibold ${
                ativa ? "border-brand-pressed bg-brand text-bg" : feita ? "border-brand-pressed bg-surface text-brand" : "border-line bg-surface text-text-3"
              }`}>
                {feita ? <IconCheck /> : i + 1}
                <span className="sr-only">{`Etapa ${i + 1}: ${e.nome}${feita ? ", concluída" : ativa ? ", atual" : ""}`}</span>
              </span>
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
  const [dias, setDias] = useState<number[]>([1, 2, 3, 4, 5, 6]);
  const [abre, setAbre] = useState(DEFAULT_OPENS);
  const [fecha, setFecha] = useState(DEFAULT_CLOSES);
  // Etapa 4
  const [foto, setFoto] = useState<string | null>(null);

  const alterar = (i: number, parte: Partial<Servico>) => setServicos(l => l.map((s, k) => k === i ? { ...s, ...parte } : s));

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
  const ok3 = !dias.length || fecha > abre;
  const podeAvancar = [ok1, ok2, ok3, true][etapa];

  const pre = JSON.stringify({
    dias, abre, fecha,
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
    <main className="mx-auto flex w-full max-w-[448px] flex-1 flex-col gap-8 px-4 pb-12 pt-8">
      <Logo />
      <Etapas atual={etapa} />

      <div className="flex flex-col gap-2">
        <h1 ref={titulo} tabIndex={-1} className="text-h1 outline-none">{ETAPAS[etapa].titulo}</h1>
        <p className="text-body text-text-2">{ETAPAS[etapa].ajuda}</p>
      </div>

      <form action={action} onSubmit={aoEnviar} noValidate className="flex flex-col gap-8">
        <input type="hidden" name="pre" value={pre} />
        <input type="hidden" name="foto" value={foto ?? ""} />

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
              <label className="flex items-center gap-2 text-card font-semibold">
                <input type="checkbox" className="size-5 accent-brand" checked={s.on} onChange={e => alterar(i, { on: e.target.checked })} />
                {s.name.trim() || "Novo serviço"}
              </label>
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
        </fieldset>

        {/* Etapa 3 — horários */}
        <fieldset hidden={etapa !== 2} className="flex min-w-0 flex-col gap-6">
          <legend className="sr-only">Dias e horário de atendimento</legend>
          <div className="flex flex-col gap-2">
            <p className="text-label text-text">Dias em que você atende</p>
            <div className="flex flex-wrap gap-2">
              {ORDEM_DIAS.map(d => {
                const on = dias.includes(d);
                return <button key={d} type="button" aria-pressed={on}
                  onClick={() => setDias(l => on ? l.filter(x => x !== d) : [...l, d])}
                  className={`relative h-10 min-w-14 rounded-full border px-3 text-card transition before:absolute before:-inset-1 active:scale-95 ${on ? "selecionado" : "border-line bg-surface text-text-2 hover:border-border-strong"}`}>
                  {weekdays[d].slice(0, 3)}
                </button>;
              })}
            </div>
          </div>
          {dias.length > 0
            ? <div className="flex flex-col gap-2">
              <p className="text-label text-text">Horário</p>
              <div className="grid grid-cols-2 gap-2">
                <label className="agenda-label">Abre<input className="agenda-input min-w-0" type="time" value={abre} onChange={e => setAbre(e.target.value)} /></label>
                <label className="agenda-label">Fecha<input className="agenda-input min-w-0" type="time" value={fecha} onChange={e => setFecha(e.target.value)} /></label>
              </div>
              {!ok3 && <p role="alert" className="text-caption text-error">Feche depois de abrir.</p>}
              <p className="text-caption text-text-3">O mesmo horário vale para todos os dias marcados. Depois você pode mudar dia a dia em Configurações.</p>
            </div>
            : <p className="text-body-sm text-text-2">Nenhum dia marcado: você configura o expediente depois, em Configurações.</p>}
        </fieldset>

        {/* Etapa 4 — foto */}
        <div hidden={etapa !== 3} className="flex flex-col gap-4">
          <FotoBarbearia onMudar={setFoto} />
        </div>

        {state.erro && (
          <p role="alert" className="rounded-sm border border-error-line bg-error-bg p-4 text-body-sm text-error">{state.erro}</p>
        )}

        <div className="flex flex-col gap-2">
          <div className="grid gap-2" style={{ gridTemplateColumns: etapa > 0 ? "1fr 2fr" : "1fr" }}>
            {etapa > 0 && <Button type="button" variant="secondary" disabled={pending} onClick={() => setEtapa(etapa - 1)}>Voltar</Button>}
            {ultima
              ? <Button type="submit" loading={pending}>Entrar na Navaja</Button>
              : <Button type="button" disabled={!podeAvancar} onClick={() => setEtapa(etapa + 1)}>Continuar</Button>}
          </div>
          {etapa === 0 && !ok1 && faltando1.length > 0 && (
            <p className="text-center text-caption text-text-2">Falta preencher: {faltando1.join(", ")}.</p>
          )}
          {etapa > 0 && !ultima && <p className="text-center text-caption text-text-3">Você pode mudar tudo isso depois em Configurações.</p>}
        </div>
      </form>
    </main>
  );
}

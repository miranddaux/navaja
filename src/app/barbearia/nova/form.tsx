"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Button, Spinner } from "@/components/Button";
import { Field } from "@/components/Field";
import { Logo } from "@/components/Logo";
import { createClient } from "@/lib/supabase/client";
import {
  limparSlug, mascaraTelefone, slugify,
  validarNome, validarSlugFormato, validarTelefone, type Estado,
} from "@/lib/validate";
import { DEFAULT_CLOSES, DEFAULT_OPENS, parsePrice, weekdays } from "@/lib/agenda";
import { FotoBarbearia } from "@/components/FotoBarbearia";
import { criarBarbearia } from "./actions";

// Valores que já vêm prontos: quem só quer começar toca em "Criar barbearia" e edita depois em Configurações.
const MODELOS = [
  { name: "Corte", minutes: 45, price: "45" },
  { name: "Barba", minutes: 30, price: "35" },
  { name: "Corte + barba", minutes: 75, price: "70" },
];
const ORDEM_DIAS = [1, 2, 3, 4, 5, 6, 0];
const DURACOES = [15, 20, 30, 40, 45, 60, 75, 90, 120];

type Servico = { name: string; minutes: number; price: string; on: boolean };

export default function FormBarbearia() {
  const [state, action, pending] = useActionState(criarBarbearia, {});
  const [nome, setNome] = useState("");
  const [slug, setSlug] = useState("");
  const [slugManual, setSlugManual] = useState(false); // se a pessoa editou, paramos de sincronizar
  const [wpp, setWpp] = useState("");
  const [disp, setDisp] = useState<"idle" | "checando" | "livre" | "ocupado" | "falhou">("idle");
  const reqId = useRef(0);
  const [foto, setFoto] = useState<string | null>(null);
  const [dias, setDias] = useState<number[]>([1, 2, 3, 4, 5, 6]);
  const [abre, setAbre] = useState(DEFAULT_OPENS);
  const [fecha, setFecha] = useState(DEFAULT_CLOSES);
  const [servicos, setServicos] = useState<Servico[]>(MODELOS.map(m => ({ ...m, on: true })));
  const alterar = (i: number, parte: Partial<Servico>) => setServicos(l => l.map((s, k) => k === i ? { ...s, ...parte } : s));
  const horarioOk = !dias.length || fecha > abre;
  const precosOk = servicos.every(s => !s.on || parsePrice(s.price) !== undefined);
  const nomesOk = servicos.every(s => !s.on || s.name.trim().length >= 2);
  const pre = JSON.stringify({
    dias, abre, fecha,
    servicos: servicos.filter(s => s.on).map(s => ({ name: s.name.trim(), minutes: s.minutes, price: parsePrice(s.price) ?? null })),
  });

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

  const pronto =
    vNome.nivel === "ok" && vWpp.nivel === "ok" && formatoSlug.nivel === "ok" && disp !== "ocupado" && horarioOk && precosOk && nomesOk;
  const faltando = [
    vNome.nivel !== "ok" && "o nome",
    formatoSlug.nivel !== "ok" && "o endereço do link",
    vWpp.nivel !== "ok" && "o WhatsApp",
    !horarioOk && "o horário (feche depois de abrir)",
    !(precosOk && nomesOk) && "os serviços",
  ].filter(Boolean) as string[];

  return (
    <main className="mx-auto flex w-full max-w-[448px] flex-1 flex-col gap-8 px-4 pb-12 pt-12">
      <Logo />
      <div className="flex flex-col gap-2">
        <h1 className="text-h1">Sua barbearia</h1>
        <p className="text-body text-text-2">Crie o link que seus clientes vão usar para agendar.</p>
      </div>

      <form action={action} noValidate className="flex flex-col gap-6">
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
          ajuda={'Os clientes podem falar com a barbearia por esse número.'} />
        <input type="hidden" name="pre" value={pre} />
        <input type="hidden" name="foto" value={foto ?? ""} />

        <section className="flex flex-col gap-4 border-t border-line pt-6" aria-labelledby="pre-agenda">
          <div className="flex flex-col gap-1">
            <h2 id="pre-agenda" className="text-h3">Deixe a agenda pronta <span className="text-body-sm font-normal text-text-3">(opcional)</span></h2>
            <p className="text-body-sm text-text-2">Já preenchemos o mais comum. Mude o que quiser; depois dá para editar tudo em Configurações.</p>
          </div>

          <div className="flex flex-col gap-2">
            <p className="text-label text-text">Foto (opcional)</p>
            <FotoBarbearia onMudar={setFoto} />
          </div>

          <fieldset className="flex min-w-0 flex-col gap-2">
            <legend className="mb-2 text-label text-text">Dias e horário de atendimento</legend>
            <div className="flex flex-wrap gap-2">
              {ORDEM_DIAS.map(d => {
                const on = dias.includes(d);
                return <button key={d} type="button" aria-pressed={on}
                  onClick={() => setDias(l => on ? l.filter(x => x !== d) : [...l, d])}
                  className={`relative h-10 min-w-12 rounded-full border px-3 text-card transition before:absolute before:-inset-1 active:scale-95 ${on ? "selecionado" : "border-line bg-surface text-text-2 hover:border-border-strong"}`}>
                  {weekdays[d].slice(0, 3)}
                </button>;
              })}
            </div>
            {dias.length > 0 && <div className="grid grid-cols-2 gap-2">
              <label className="agenda-label">Abre<input className="agenda-input min-w-0" type="time" value={abre} onChange={e => setAbre(e.target.value)} /></label>
              <label className="agenda-label">Fecha<input className="agenda-input min-w-0" type="time" value={fecha} onChange={e => setFecha(e.target.value)} /></label>
            </div>}
            {!horarioOk && <p role="alert" className="text-caption text-error">Feche depois de abrir.</p>}
          </fieldset>

          <fieldset className="flex min-w-0 flex-col gap-2">
            <legend className="mb-2 text-label text-text">Serviços e valores</legend>
            <ul className="flex flex-col gap-2">
              {servicos.map((s, i) => <li key={i} className={`flex flex-col gap-2 rounded-md border bg-surface-1 p-4 ${s.on ? "border-line" : "border-line opacity-60"}`}>
                <label className="flex items-center gap-2 text-card font-semibold">
                  <input type="checkbox" className="size-5 accent-brand" checked={s.on} onChange={e => alterar(i, { on: e.target.checked })} />
                  Oferecer este serviço
                </label>
                {s.on && <div className="grid grid-cols-[1fr_96px] gap-2">
                  <label className="agenda-label col-span-2 sm:col-span-1">Nome<input className="agenda-input min-w-0" value={s.name} maxLength={80} onChange={e => alterar(i, { name: e.target.value })} /></label>
                  <label className="agenda-label">Valor (R$)<input className="agenda-input min-w-0" inputMode="decimal" value={s.price} onChange={e => alterar(i, { price: e.target.value })} /></label>
                  <label className="agenda-label col-span-2">Duração
                    <select className="agenda-input min-w-0" value={s.minutes} onChange={e => alterar(i, { minutes: Number(e.target.value) })}>
                      {DURACOES.map(m => <option key={m} value={m}>{m} min</option>)}
                    </select>
                  </label>
                </div>}
              </li>)}
            </ul>
          </fieldset>
        </section>

        {state.erro && (
          <p role="alert" className="rounded-sm border border-error-line bg-error-bg p-4 text-body-sm text-error">{state.erro}</p>
        )}

        <div className="flex flex-col gap-2">
          <Button type="submit" loading={pending} disabled={!pronto}>Criar barbearia</Button>
          {!pronto && faltando.length > 0 && (
            <p className="text-center text-caption text-text-2">Falta preencher: {faltando.join(", ")}.</p>
          )}
        </div>
      </form>
    </main>
  );
}

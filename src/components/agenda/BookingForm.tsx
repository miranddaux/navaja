"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Button } from "../Button";
import { Field } from "../Field";
import { IconChevron } from "../Icons";
import { ServicePicker } from "./ServicePicker";
import { createClient } from "@/lib/supabase/client";
import { guardarReserva } from "@/lib/minhas-reservas";
import { clock, dayInShop, dayLabel, offsetDay, type Service } from "@/lib/agenda";
import { mascaraTelefone, soDigitos, validarTelefone } from "@/lib/validate";

export function BookingForm({
  slug,
  services,
  initialDay,
  initialService,
  manual = false,
}: {
  slug: string;
  services: Service[];
  initialDay: string;
  initialService?: string;
  manual?: boolean;
}) {
  const [service, setService] = useState(initialService ?? services[0]?.id ?? "");
  const [day, setDay] = useState(initialDay);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const today = dayInShop();
  if (!services.length)
    return <div className="agenda-card items-center py-8 text-center">
      <p className="text-h4">Agenda ainda não aberta</p>
      <p className="text-body text-text-2">A barbearia está preparando os horários. Fale com ela pelo WhatsApp para agendar.</p>
    </div>;

  return (
    <section className="flex max-w-md flex-col gap-6">
      <ServicePicker opcoes={services} valor={service} onChange={setService} />
      <DiaPicker day={day} today={today} onChange={setDay} />
      {day >= today && day <= offsetDay(today, 60) && (
        <Times key={service + day} serviceName={services.find((x) => x.id === service)?.name ?? ""} {...{ slug, service, day, manual, name, phone, setName, setPhone }} />
      )}
    </section>
  );
}

const DIAS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

// Faixa de 14 dias (1 toque) + "Outra data" para até 60 dias. Dia escolhido = estado selecionado do app.
// Começa alinhada à grade (16 px à esquerda) e vaza só à direita: o dia cortado mostra que dá para rolar.
// Pontinhos mostram em que "página" da faixa a pessoa está; no computador há setas, pois não há dedo.
function DiaPicker({ day, today, onChange }: { day: string; today: string; onChange: (d: string) => void }) {
  const [outra, setOutra] = useState(false);
  const faixa = useRef<HTMLDivElement>(null);
  const [pagina, setPagina] = useState(0);
  const [paginas, setPaginas] = useState(1);
  const dias = Array.from({ length: 14 }, (_, i) => offsetDay(today, i));
  const fora = !dias.includes(day);

  useEffect(() => {
    const el = faixa.current;
    if (!el) return;
    const medir = () => {
      const total = Math.max(1, Math.ceil(el.scrollWidth / el.clientWidth - 0.05));
      const sobra = el.scrollWidth - el.clientWidth;
      setPaginas(total);
      setPagina(sobra > 0 ? Math.round((el.scrollLeft / sobra) * (total - 1)) : 0);
    };
    medir();
    el.addEventListener("scroll", medir, { passive: true });
    window.addEventListener("resize", medir);
    return () => { el.removeEventListener("scroll", medir); window.removeEventListener("resize", medir); };
  }, []);
  const rolar = (sentido: 1 | -1) => faixa.current?.scrollBy({ left: sentido * faixa.current.clientWidth * 0.8, behavior: "smooth" });
  const seta = "hidden size-8 items-center justify-center rounded-full border border-line bg-surface text-text-2 transition hover:border-border-strong hover:text-text active:scale-95 md:flex";

  return (
    <fieldset className="relative flex min-w-0 flex-col gap-2">
      <legend className="mb-2 text-card text-text">Dia <span className="font-normal text-text-3">· {dayLabel(day)}</span></legend>
      {paginas > 1 && (
        <div className="absolute right-0 top-0 flex gap-2">
          <button type="button" aria-label="Dias anteriores" onClick={() => rolar(-1)} className={seta}><IconChevron dir="left" /></button>
          <button type="button" aria-label="Próximos dias" onClick={() => rolar(1)} className={seta}><IconChevron dir="right" /></button>
        </div>
      )}
      <div ref={faixa} role="radiogroup" className="-mx-4 flex snap-x scroll-px-4 gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {dias.map((d, i) => {
          const dow = new Date(d + "T12:00:00Z").getUTCDay();
          return (
            <label key={d} className="relative flex h-[72px] w-11 shrink-0 cursor-pointer snap-start flex-col items-center justify-center gap-1 rounded-full border border-line bg-surface text-text-2 transition hover:border-border-strong has-checked:selecionado has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand active:scale-95">
              <input type="radio" name="dia" className="sr-only" checked={day === d} onChange={() => onChange(d)} />
              <span className="text-caption">{i === 0 ? "Hoje" : DIAS[dow]}</span>
              <span className="text-h4 leading-none">{Number(d.slice(8, 10))}</span>
            </label>
          );
        })}
      </div>
      {paginas > 1 && (
        <div aria-hidden className="flex justify-center gap-1.5">
          {Array.from({ length: paginas }, (_, i) => (
            <span key={i} className={`h-1.5 rounded-full transition-all duration-200 ${i === pagina ? "w-4 bg-brand" : "w-1.5 bg-border-strong"}`} />
          ))}
        </div>
      )}
      <div className="mt-1 flex flex-col gap-2">
        {!outra && !fora ? (
          <button type="button" onClick={() => setOutra(true)} className="self-start text-link-btn text-text underline underline-offset-4 decoration-text-3 hover:decoration-text">Outra data</button>
        ) : (
          <input className="agenda-input" type="date" aria-label="Outra data" value={day} min={today} max={offsetDay(today, 60)} onChange={(e) => e.target.value && onChange(e.target.value)} />
        )}
      </div>
    </fieldset>
  );
}

function Times({
  serviceName,
  slug,
  service,
  day,
  manual,
  name,
  phone,
  setName,
  setPhone,
}: {
  serviceName: string;
  slug: string;
  service: string;
  day: string;
  manual: boolean;
  name: string;
  phone: string;
  setName: (s: string) => void;
  setPhone: (s: string) => void;
}) {
  const [slots, setSlots] = useState<string[] | null>(null);
  const [chosen, setChosen] = useState("");
  const [reload, setReload] = useState(0);
  const [loadError, setLoadError] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const attempt = useRef<{ payload: string; token: string } | null>(null);
  useEffect(() => {
    let ignore = false;
    async function load() {
      const { data, error } = await createClient().rpc("agenda_slots", {
        p_slug: slug,
        p_service: service,
        p_day: day,
      });
      if (ignore) return;
      setLoadError(Boolean(error));
      setSlots(error ? [] : data.map((row: { starts_at: string }) => row.starts_at));
    }
    void load().catch(() => {
      if (!ignore) {
        setLoadError(true);
        setSlots([]);
      }
    });
    return () => {
      ignore = true;
    };
  }, [slug, service, day, reload]);

  async function book(e: FormEvent) {
    e.preventDefault();
    if (busy || !chosen || name.trim().length < 2 || validarTelefone(phone).nivel !== "ok") return;
    setBusy(true);
    setMessage("");
    try {
      const payload = JSON.stringify([chosen, name.trim(), phone]);
      if (attempt.current?.payload !== payload) attempt.current = { payload, token: crypto.randomUUID() };
      const token = attempt.current.token;
      const { error } = await createClient().rpc("agenda_book", {
        p_slug: slug,
        p_service: service,
        p_start: chosen,
        p_name: name.trim(),
        p_phone: "55" + soDigitos(phone),
        p_token: token,
      });
      if (error?.message === "unavailable") {
        setChosen("");
        setSlots(null);
        setReload((n) => n + 1);
        setMessage("Esse horário ficou indisponível. Escolha outro.");
      } else if (error) {
        setMessage("Não foi possível confirmar. Confira os dados e tente novamente.");
      } else {
        if (!manual) guardarReserva(slug, token);
        window.location.assign(manual ? "/agenda?dia=" + day : "/reserva#" + token);
      }
    } catch {
      setMessage("Confira sua conexão e tente confirmar novamente.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={book} className="flex flex-col gap-8">
      <fieldset disabled={busy} className="flex flex-col gap-3">
        <legend className="mb-3 text-card text-text">
          Horários disponíveis <span className="font-normal text-text-3">· horário de Brasília</span>
        </legend>
        {slots === null ? (
          <p role="status" className="text-body text-text-2">Buscando horários…</p>
        ) : loadError ? (
          <Button type="button" variant="secondary" onClick={() => setReload((n) => n + 1)}>
            Tentar carregar horários
          </Button>
        ) : slots.length === 0 ? (
          <p className="rounded-md border border-line bg-surface-1 p-4 text-body text-text-2">Sem horários livres neste dia. Tente outro dia.</p>
        ) : (
          <div className="flex flex-col gap-6">
            {[["Manhã", (h: number) => h < 12], ["Tarde", (h: number) => h >= 12 && h < 18], ["Noite", (h: number) => h >= 18]].map(([titulo, dentro]) => {
              const lista = slots.filter((x) => (dentro as (h: number) => boolean)(Number(clock(x).slice(0, 2))));
              if (!lista.length) return null;
              return (
                <div key={titulo as string} className="flex flex-col gap-2">
                  <p className="text-label uppercase tracking-wide text-text-3">{titulo as string}</p>
                  <div className="grid grid-cols-4 gap-2">
                    {lista.map((s) => (
                      <label
                        key={s}
                        className="relative flex h-10 cursor-pointer items-center justify-center rounded-full border border-line bg-surface text-body font-medium text-text transition before:absolute before:inset-x-0 before:-inset-y-1 before:content-[''] hover:border-border-strong has-checked:selecionado has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand"
                      >
                        <input className="sr-only" type="radio" name="hora" required checked={chosen === s} onChange={() => setChosen(s)} />
                        {clock(s)}
                      </label>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </fieldset>
      {chosen && (
        <>
          <div className="flex flex-col gap-1 rounded-md border border-line bg-surface-1 p-4">
            <p className="text-caption text-text-3">Seu agendamento</p>
            <p className="text-h4">{serviceName}</p>
            <p className="text-body text-text-2">{dayLabel(day)} · {clock(chosen)}</p>
          </div>
          <div className="flex flex-col gap-6">
            <Field
              id="nome"
              label={manual ? "Nome do cliente" : "Seu nome"}
              placeholder="Ex.: João Silva"
              autoComplete={manual ? "off" : "given-name"}
              required
              minLength={2}
              maxLength={80}
              value={name}
              onChange={setName}
            />
            <Field
              id="telefone"
              label={manual ? "WhatsApp do cliente" : "Seu WhatsApp"}
              autoComplete={manual ? "off" : "tel-national"}
              placeholder="(17) 99999-8888"
              type="tel"
              inputMode="tel"
              required
              value={phone}
              onChange={(v) => setPhone(mascaraTelefone(v))}
              estado={validarTelefone(phone)}
              ajuda="A barbearia usa o nome e o telefone só para atender e falar sobre esta reserva."
            />
          </div>
          <div className="flex flex-col gap-2">
            <Button loading={busy} disabled={name.trim().length < 2 || validarTelefone(phone).nivel !== "ok"} className="w-full">
              Confirmar agendamento
            </Button>
            {(name.trim().length < 2 || validarTelefone(phone).nivel !== "ok") && (
              <p className="text-center text-caption text-text-2">
                Falta: {[name.trim().length < 2 && "nome", validarTelefone(phone).nivel !== "ok" && "WhatsApp"].filter(Boolean).join(" e ")}.
              </p>
            )}
          </div>
        </>
      )}
      {message && <p role="alert" className="agenda-erro">{message}</p>}
    </form>
  );
}

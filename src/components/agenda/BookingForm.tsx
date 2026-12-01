"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Button } from "../Button";
import { Field } from "../Field";
import { createClient } from "@/lib/supabase/client";
import { clock, dayInShop, offsetDay, type Service } from "@/lib/agenda";
import { mascaraTelefone, soDigitos, validarTelefone } from "@/lib/validate";

export function BookingForm({
  slug,
  services,
  initialDay,
  manual = false,
}: {
  slug: string;
  services: Service[];
  initialDay: string;
  manual?: boolean;
}) {
  const [service, setService] = useState(services[0]?.id ?? "");
  const [day, setDay] = useState(initialDay);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const today = dayInShop();
  if (!services.length) return <p>A barbearia ainda não disponibilizou serviços para agendamento.</p>;

  return (
    <section className="flex max-w-md flex-col gap-6">
      <label className="agenda-label">
        Serviço
        <select className="agenda-input" value={service} onChange={(e) => setService(e.target.value)}>
          {services.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} · {s.minutes} min
            </option>
          ))}
        </select>
      </label>
      <label className="agenda-label">
        Dia
        <input
          className="agenda-input"
          type="date"
          value={day}
          min={today}
          max={offsetDay(today, 60)}
          onChange={(e) => setDay(e.target.value)}
        />
      </label>
      {day >= today && day <= offsetDay(today, 60) && (
        <Times key={service + day} {...{ slug, service, day, manual, name, phone, setName, setPhone }} />
      )}
    </section>
  );
}

function Times({
  slug,
  service,
  day,
  manual,
  name,
  phone,
  setName,
  setPhone,
}: {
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
        window.location.assign(manual ? "/agenda?dia=" + day : "/reserva#" + token);
      }
    } catch {
      setMessage("Confira sua conexão e tente confirmar novamente.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={book} className="flex flex-col gap-6">
      <fieldset disabled={busy} className="flex flex-wrap gap-2">
        <legend className="mb-2 text-card text-text-2">Horários disponíveis · Brasília</legend>
        {slots === null ? (
          <p role="status">Buscando horários…</p>
        ) : loadError ? (
          <Button type="button" variant="secondary" onClick={() => setReload((n) => n + 1)}>
            Tentar carregar horários
          </Button>
        ) : slots.length === 0 ? (
          <p>Sem horários disponíveis neste dia.</p>
        ) : (
          slots.map((s) => (
            <label
              key={s}
              className="cursor-pointer rounded-full border border-line px-4 py-2 has-checked:border-brand has-checked:text-brand focus-within:outline"
            >
              <input
                className="sr-only"
                type="radio"
                name="hora"
                required
                checked={chosen === s}
                onChange={() => setChosen(s)}
              />
              {clock(s)}
            </label>
          ))
        )}
      </fieldset>
      {chosen && (
        <>
          <Field
            id="nome"
            label="Nome do cliente"
            autoComplete={manual ? "off" : "given-name"}
            required
            minLength={2}
            maxLength={80}
            value={name}
            onChange={setName}
          />
          <Field
            id="telefone"
            label="WhatsApp com DDD"
            autoComplete={manual ? "off" : "tel-national"}
            type="tel"
            required
            value={phone}
            onChange={(v) => setPhone(mascaraTelefone(v))}
            estado={validarTelefone(phone)}
          />
          <p className="text-body-sm text-text-2">
            A barbearia usa o nome e o telefone para atender e falar sobre esta reserva.
          </p>
          <Button loading={busy} disabled={name.trim().length < 2 || validarTelefone(phone).nivel !== "ok"}>
            Confirmar agendamento
          </Button>
        </>
      )}
      {message && <p role="alert">{message}</p>}
    </form>
  );
}

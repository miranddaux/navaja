"use client";
import { useEffect, useState } from "react";
import { ButtonLink } from "../Button";
import { createClient } from "@/lib/supabase/client";
import { dateLabel } from "@/lib/agenda";
import { esquecerReserva, reservasDaBarbearia } from "@/lib/minhas-reservas";

type Recibo = { token: string; service_name: string; starts_at: string };

// Quem já marcou volta à página da barbearia e vê o horário na hora, com acesso a ver ou cancelar.
export function MinhaReserva({ slug }: { slug: string }) {
  const [lista, setLista] = useState<Recibo[]>([]);
  useEffect(() => {
    let vivo = true;
    (async () => {
      const db = createClient();
      const achadas: Recibo[] = [];
      for (const r of reservasDaBarbearia(slug)) {
        const { data } = await db.rpc("agenda_receipt", { p_token: r.t }).maybeSingle<{ service_name: string; starts_at: string; cancelled: boolean }>();
        if (data && !data.cancelled && Date.parse(data.starts_at) > Date.now()) achadas.push({ token: r.t, service_name: data.service_name, starts_at: data.starts_at });
        else if (!data || data.cancelled || Date.parse(data.starts_at) <= Date.now()) esquecerReserva(r.t);
      }
      if (vivo) setLista(achadas);
    })().catch(() => {});
    return () => { vivo = false; };
  }, [slug]);
  if (!lista.length) return null;
  return (
    <section aria-label="Seu horário marcado" className="flex flex-col gap-2">
      {lista.map((r) => (
        <div key={r.token} className="flex items-center justify-between gap-4 rounded-md border border-ok-line bg-ok-bg p-4">
          <div className="flex min-w-0 flex-col gap-1">
            <p className="text-label text-ok">Seu horário marcado</p>
            <p className="truncate text-h4">{r.service_name}</p>
            <p className="text-body-sm text-text">{dateLabel(r.starts_at)}</p>
          </div>
          <ButtonLink href={`/reserva#${r.token}`} variant="secondary" className="shrink-0">Ver ou cancelar</ButtonLink>
        </div>
      ))}
    </section>
  );
}

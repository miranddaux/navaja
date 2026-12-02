"use client";
import { useEffect, useState } from "react";
import { Button, ButtonLink } from "../Button";
import { createClient } from "@/lib/supabase/client";
import { dateLabel, podeCancelar } from "@/lib/agenda";
import { esquecerReserva, reservasDaBarbearia } from "@/lib/minhas-reservas";
import { waLink } from "@/lib/whatsapp";

type Recibo = { token: string; service_name: string; starts_at: string; whatsapp: string | null };

// Quem já marcou volta à página da barbearia e vê o horário na hora: Ver, ou Cancelar (até 2 h antes).
export function MinhaReserva({ slug }: { slug: string }) {
  const [lista, setLista] = useState<Recibo[]>([]);
  const [confirmando, setConfirmando] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState("");
  useEffect(() => {
    let vivo = true;
    (async () => {
      const db = createClient();
      const achadas: Recibo[] = [];
      for (const r of reservasDaBarbearia(slug)) {
        const { data } = await db.rpc("agenda_receipt", { p_token: r.t }).maybeSingle<{ service_name: string; starts_at: string; cancelled: boolean; whatsapp: string | null }>();
        if (data && !data.cancelled && Date.parse(data.starts_at) > Date.now()) achadas.push({ token: r.t, service_name: data.service_name, starts_at: data.starts_at, whatsapp: data.whatsapp });
        else esquecerReserva(r.t);
      }
      if (vivo) setLista(achadas);
    })().catch(() => {});
    return () => { vivo = false; };
  }, [slug]);

  async function cancelar(token: string) {
    setBusy(true); setErro("");
    try {
      const { data, error } = await createClient().rpc("agenda_cancel", { p_token: token });
      if (error) setErro("Não foi possível cancelar. Tente de novo.");
      else if (!data) setErro("Faltam menos de 2 horas. Para cancelar, fale com a barbearia.");
      else { esquecerReserva(token); setLista((l) => l.filter((x) => x.token !== token)); }
    } catch { setErro("Confira sua conexão e tente de novo."); }
    finally { setBusy(false); setConfirmando(null); }
  }

  if (!lista.length) return null;
  return (
    <section aria-label="Seu horário marcado" className="flex flex-col gap-2">
      {lista.map((r) => {
        const livre = podeCancelar(r.starts_at);
        return (
          <div key={r.token} className="flex flex-col gap-4 rounded-md border border-ok-line bg-ok-bg p-4">
            <div className="flex flex-col gap-1">
              <p className="text-label text-ok">Seu horário marcado</p>
              <p className="text-h4">{r.service_name}</p>
              <p className="text-body-sm text-text">{dateLabel(r.starts_at)}</p>
            </div>
            {confirmando === r.token ? (
              <div role="alertdialog" aria-label="Confirmar cancelamento" className="flex flex-col gap-2 rounded-sm border border-error-line bg-error-bg p-4">
                <p className="text-body-sm text-text">Cancelar e liberar este horário?</p>
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="danger" loading={busy} onClick={() => cancelar(r.token)}>Sim, cancelar</Button>
                  <Button variant="secondary" disabled={busy} onClick={() => setConfirmando(null)}>Manter</Button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <ButtonLink href={`/reserva#${r.token}`} variant="secondary" className="w-full">Ver</ButtonLink>
                {livre
                  ? <Button variant="ghost" onClick={() => { setErro(""); setConfirmando(r.token); }}>Cancelar</Button>
                  : r.whatsapp
                    ? <ButtonLink href={waLink(r.whatsapp, "Olá! Preciso falar sobre meu horário de " + r.service_name + " em " + dateLabel(r.starts_at) + ".")} target="_blank" rel="noreferrer" variant="ghost">Falar com a barbearia</ButtonLink>
                    : null}
              </div>
            )}
            {!livre && confirmando !== r.token && <p className="text-caption text-text-2">Faltam menos de 2 horas: para cancelar ou remarcar, fale com a barbearia.</p>}
            {erro && <p role="alert" className="agenda-erro">{erro}</p>}
          </div>
        );
      })}
    </section>
  );
}

"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Button, ButtonLink } from "@/components/Button";
import { CopyButton } from "@/components/CopyButton";
import { createClient } from "@/lib/supabase/client";
import { dateLabel, podeCancelar } from "@/lib/agenda";
import { waLink } from "@/lib/whatsapp";
import { esquecerReserva } from "@/lib/minhas-reservas";

type Receipt = {
  shop_name: string;
  whatsapp: string;
  service_name: string;
  starts_at: string;
  cancelled: boolean;
};

function subscribe(listener: () => void) {
  window.addEventListener("hashchange", listener);
  return () => window.removeEventListener("hashchange", listener);
}

export default function ReceiptPage() {
  const token = useSyncExternalStore(
    subscribe,
    () => window.location.hash.slice(1),
    () => "",
  );
  return <ReceiptDetails key={token} token={token} />;
}

function ReceiptDetails({ token }: { token: string }) {
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [message, setMessage] = useState("");
  const [canCancel, setCanCancel] = useState(false);
  const [version, setVersion] = useState(0);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let live = true;
    async function load() {
      if (!/^[0-9a-f-]{36}$/i.test(token)) {
        setMessage("Link de reserva inválido.");
        return;
      }
      const { data, error } = await createClient()
        .rpc("agenda_receipt", { p_token: token })
        .maybeSingle<Receipt>();
      if (!live) return;
      setReceipt(data);
      setCanCancel(Boolean(data && podeCancelar(data.starts_at)));
      setMessage(error ? "Falha ao consultar a reserva." : data ? "" : "Reserva não encontrada.");
    }
    void load().catch(() => {
      if (live) setMessage("Falha ao consultar a reserva.");
    });
    return () => {
      live = false;
    };
  }, [version, token]);
  async function cancel() {
    setBusy(true);
    try {
      const { data, error } = await createClient().rpc("agenda_cancel", { p_token: token });
      if (error) setMessage("Falha ao cancelar. Tente novamente.");
      else {
        setConfirm(false);
        if (data) esquecerReserva(token);
        setVersion((v) => v + 1);
        if (!data) setMessage("Não foi possível cancelar: faltam menos de 2 horas. Fale com a barbearia.");
      }
    } catch {
      setMessage("Confira sua conexão e tente cancelar novamente.");
    } finally {
      setBusy(false);
    }
  }
  const ok = receipt && !receipt.cancelled;
  return (
    <main className="agenda-page max-w-md">
      <header className="flex flex-col items-center gap-4 text-center">
        {receipt && (
          <span aria-hidden className={`flex size-14 items-center justify-center rounded-full border ${ok ? "border-ok-line bg-ok-bg text-ok" : "border-line bg-surface-3 text-text-2"}`}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none"><path d={ok ? "M5 12.5l4.5 4.5L19 7.5" : "M6 6l12 12M18 6L6 18"} stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </span>
        )}
        <h1 className="text-h1">
          {receipt ? (receipt.cancelled ? "Reserva cancelada" : "Agendamento confirmado") : "Sua reserva"}
        </h1>
      </header>
      {receipt && (
        <>
          <section className="agenda-card">
            <p className="text-caption text-text-3">Barbearia</p>
            <h2 className="text-h3">{receipt.shop_name}</h2>
            <div className="flex flex-col gap-1">
              <p className="text-h4">{receipt.service_name}</p>
              <p className="text-body text-text-2">{dateLabel(receipt.starts_at)} · Brasília</p>
            </div>
          </section>
          {receipt.cancelled && receipt.whatsapp && (
            <div className="flex flex-col gap-4">
              <p className="text-center text-body text-text-2">O horário foi liberado. Se quiser, avise a barbearia.</p>
              <ButtonLink href={waLink(receipt.whatsapp, "Olá! Precisei cancelar meu horário de " + receipt.service_name + " em " + dateLabel(receipt.starts_at) + ".")}
                rel="noreferrer" target="_blank" variant="secondary">Avisar a barbearia pelo WhatsApp</ButtonLink>
            </div>
          )}
          {!receipt.cancelled && (
            <div className="flex flex-col gap-4">
              <p className="text-center text-body text-text-2">Para ver ou cancelar este horário, volte a este link. Ele também fica salvo neste aparelho, na página da barbearia.</p>
              <div className="flex flex-col gap-2">
                <CopyButton texto={window.location.href} rotulo="Copiar link da reserva" className="w-full" />
                {receipt.whatsapp && (
                  <ButtonLink
                    href={waLink(
                      receipt.whatsapp,
                      "Olá! Agendei " + receipt.service_name + " para " + dateLabel(receipt.starts_at) + ".",
                    )}
                    rel="noreferrer"
                    target="_blank"
                    variant="secondary"
                  >
                    Conversar pelo WhatsApp
                  </ButtonLink>
                )}
              </div>
              {canCancel &&
                (confirm ? (
                  <div className="agenda-card items-center text-center">
                    <p className="text-h4">Cancelar e liberar o horário?</p>
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <Button variant="danger" loading={busy} onClick={cancel}>Sim, cancelar</Button>
                      <Button variant="ghost" disabled={busy} onClick={() => setConfirm(false)}>Manter reserva</Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex justify-center"><Button variant="ghost" onClick={() => setConfirm(true)}>Cancelar reserva</Button></div>
                ))}
              {!canCancel && Date.parse(receipt.starts_at) > new Date().getTime() && (
                <p className="text-center text-body-sm text-text-2">Faltam menos de 2 horas. Para cancelar ou remarcar, fale com a barbearia pelo WhatsApp.</p>
              )}
            </div>
          )}
        </>
      )}
      {message && <p role="alert" className="agenda-erro">{message}</p>}
      {!receipt &&
        (message ? (
          <Button onClick={() => setVersion((v) => v + 1)}>Consultar novamente</Button>
        ) : (
          <p role="status" className="text-center text-body text-text-2">Consultando…</p>
        ))}
    </main>
  );
}

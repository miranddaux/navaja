"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/Button";
import { CopyButton } from "@/components/CopyButton";
import { createClient } from "@/lib/supabase/client";
import { dateLabel } from "@/lib/agenda";
import { waLink } from "@/lib/whatsapp";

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
      setCanCancel(Boolean(data && Date.parse(data.starts_at) > Date.now()));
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
        setVersion((v) => v + 1);
        if (!data) setMessage("Confira a situação da reserva.");
      }
    } catch {
      setMessage("Confira sua conexão e tente cancelar novamente.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="agenda-page max-w-md">
      <h1 className="text-h1">
        {receipt ? (receipt.cancelled ? "Reserva cancelada" : "Agendamento confirmado") : "Sua reserva"}
      </h1>
      {receipt && (
        <>
          <section className="agenda-card">
            <h2 className="text-h3">{receipt.shop_name}</h2>
            <p>{receipt.service_name}</p>
            <p>{dateLabel(receipt.starts_at)} · Brasília</p>
          </section>
          {!receipt.cancelled && (
            <>
              <p>Guarde seu link privado para consultar ou cancelar este horário.</p>
              <CopyButton texto={window.location.href} rotulo="Copiar link da reserva" />
              {receipt.whatsapp && (
                <a
                  href={waLink(
                    receipt.whatsapp,
                    "Olá! Agendei " + receipt.service_name + " para " + dateLabel(receipt.starts_at) + ".",
                  )}
                  rel="noreferrer"
                  className="text-brand underline"
                >
                  Conversar pelo WhatsApp
                </a>
              )}
              {canCancel &&
                (confirm ? (
                  <div className="agenda-card">
                    <p>Cancelar e liberar o horário?</p>
                    <Button variant="danger" loading={busy} onClick={cancel}>
                      Sim, cancelar
                    </Button>
                    <Button variant="ghost" disabled={busy} onClick={() => setConfirm(false)}>
                      Manter reserva
                    </Button>
                  </div>
                ) : (
                  <Button variant="secondary" onClick={() => setConfirm(true)}>
                    Cancelar reserva
                  </Button>
                ))}
            </>
          )}
        </>
      )}
      {message && <p role="alert">{message}</p>}
      {!receipt &&
        (message ? (
          <Button onClick={() => setVersion((v) => v + 1)}>Consultar novamente</Button>
        ) : (
          <p>Consultando…</p>
        ))}
    </main>
  );
}

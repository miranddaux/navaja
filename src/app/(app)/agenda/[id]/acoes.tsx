"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/Button";
import { ConfirmarCancelamento } from "@/components/agenda/ConfirmarCancelamento";
import { createClient } from "@/lib/supabase/client";
import type { Status } from "@/lib/agenda";

type Props = { id: string; dia: string; temFone: boolean; status: Status; started: boolean; startLabel: string; past: boolean };

// Ações do Figma (tela 03): principal "Marcar como concluído"; abaixo "Cancelar" e "Não compareceu".
export function Acoes({ id, dia, temFone, status, started, startLabel, past }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [erro, setErro] = useState("");
  const [confirma, setConfirma] = useState(false);

  async function chamar(rotulo: string, job: () => PromiseLike<{ error: unknown; data: unknown }>, depois: () => void) {
    setBusy(rotulo); setErro("");
    try {
      const r = await job();
      if (r.error || !r.data) setErro("Não deu certo. Atualize a tela e tente de novo.");
      else depois();
    } catch { setErro("Confira sua conexão e tente de novo."); }
    finally { setBusy(null); }
  }
  const db = () => createClient();
  // Depois de qualquer ação, volta para a agenda do dia (no cancelamento, com o convite para avisar o cliente).
  const marcar = (s: "completed" | "no_show" | "open") =>
    chamar(s, () => db().rpc("agenda_owner_set_status", { p_id: id, p_status: s }), () => { router.push(`/agenda?dia=${dia}`); router.refresh(); });
  const cancelar = () =>
    chamar("cancel", () => db().rpc("agenda_owner_cancel", { p_id: id }), () => { router.push(temFone ? `/agenda?dia=${dia}&aviso=cancelado&id=${id}` : `/agenda?dia=${dia}`); router.refresh(); });

  if (status === "cancelled") return <p className="agenda-card text-body-sm text-text-2">Este horário foi cancelado e já está livre na agenda.</p>;
  if (status !== "confirmed") return <div className="flex flex-col gap-2">
    <Button variant="secondary" loading={busy === "open"} onClick={() => marcar("open")} className="w-full">Desfazer e reabrir</Button>
    {erro && <p role="alert" className="agenda-erro">{erro}</p>}
  </div>;

  return <div className="flex flex-col gap-4">
    <div className="flex flex-col gap-2">
      <Button loading={busy === "completed"} disabled={!started || busy !== null} onClick={() => marcar("completed")} className="w-full">Marcar como concluído</Button>
      {!started && <p className="text-center text-caption text-text-2">Disponível a partir das {startLabel}.</p>}
    </div>
    {confirma
      ? <ConfirmarCancelamento texto="O cliente não é avisado automaticamente: depois de cancelar, você poderá avisar pelo WhatsApp." ocupado={busy === "cancel"} onConfirmar={cancelar} onManter={() => setConfirma(false)} />
      : <div className="grid grid-cols-2 gap-2">
        {past
          ? <span />
          : <Button variant="secondary" disabled={busy !== null} onClick={() => setConfirma(true)}>Cancelar</Button>}
        <Button variant="danger" loading={busy === "no_show"} disabled={!started || busy !== null} onClick={() => marcar("no_show")}
          className={past ? "col-span-2" : ""}>Não compareceu</Button>
      </div>}
    {erro && <p role="alert" className="agenda-erro">{erro}</p>}
  </div>;
}

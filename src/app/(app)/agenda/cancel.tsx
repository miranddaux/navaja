"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/Button";

export function Cancel({ id }: { id: string }) {
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  async function cancel() {
    setBusy(true);
    try {
      const result = await createClient().rpc("agenda_owner_cancel", { p_id: id });
      setError(result.error || !result.data ? "Não foi possível cancelar este horário." : "");
      router.refresh();
    } catch { setError("Confira sua conexão e tente cancelar novamente."); }
    finally { setBusy(false); setConfirm(false); }
  }
  return <>
    {confirm ? <><Button variant="danger" loading={busy} onClick={cancel}>Sim, cancelar horário</Button>
      <Button variant="ghost" disabled={busy} onClick={() => setConfirm(false)}>Manter</Button></> :
      <Button variant="ghost" onClick={() => setConfirm(true)}>Cancelar</Button>}
    {error && <p role="alert" className="agenda-erro w-full">{error}</p>}
  </>;
}

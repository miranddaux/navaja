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
  return <div className="flex flex-wrap items-center gap-2">
    {confirm ? <><Button size="sm" variant="danger" loading={busy} onClick={cancel}>Sim, cancelar horário</Button>
      <Button size="sm" variant="ghost" disabled={busy} onClick={() => setConfirm(false)}>Manter</Button></> :
      <Button size="sm" variant="secondary" onClick={() => setConfirm(true)}>Cancelar</Button>}
    {error && <p role="alert">{error}</p>}
  </div>;
}

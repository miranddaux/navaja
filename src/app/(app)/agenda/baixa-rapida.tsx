"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/Button";
import { createClient } from "@/lib/supabase/client";

// Dar baixa em 1 toque direto no cartão: o dia a dia do barbeiro (veio / faltou) sem abrir outra tela.
export function BaixaRapida({ id }: { id: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState<"completed" | "no_show" | null>(null);
  const [erro, setErro] = useState("");
  async function marcar(status: "completed" | "no_show") {
    setBusy(status); setErro("");
    try {
      const r = await createClient().rpc("agenda_owner_set_status", { p_id: id, p_status: status });
      if (r.error || !r.data) setErro("Não deu certo. Tente de novo.");
      else router.refresh();
    } catch { setErro("Confira sua conexão e tente de novo."); }
    finally { setBusy(null); }
  }
  return <div className="flex flex-col gap-2">
    <div className="grid grid-cols-2 gap-2">
      <Button loading={busy === "completed"} disabled={busy !== null} onClick={() => marcar("completed")}>Veio</Button>
      <Button variant="danger" loading={busy === "no_show"} disabled={busy !== null} onClick={() => marcar("no_show")}>Faltou</Button>
    </div>
    {erro && <p role="alert" className="agenda-erro">{erro}</p>}
  </div>;
}

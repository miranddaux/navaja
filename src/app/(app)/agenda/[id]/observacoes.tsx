"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

// Observações do Figma: caixa de texto que salva ao sair do campo.
export function Observacoes({ id, startsAt, serviceId, name, inicial }: { id: string; startsAt: string; serviceId: string; name: string; inicial: string }) {
  const [texto, setTexto] = useState(inicial);
  const [salvo, setSalvo] = useState(inicial);
  const [estado, setEstado] = useState<"" | "salvando" | "salvo" | "erro">("");
  async function salvar() {
    if (texto === salvo) return;
    setEstado("salvando");
    try {
      const r = await createClient().rpc("agenda_owner_update", { p_id: id, p_start: startsAt, p_service: serviceId, p_name: name, p_notes: texto });
      if (r.error || !r.data) throw new Error();
      setSalvo(texto); setEstado("salvo");
    } catch { setEstado("erro"); }
  }
  return <div className="flex flex-col gap-2">
    <label htmlFor="obs" className="text-label text-text-2">Observações:</label>
    <textarea id="obs" value={texto} onChange={e => { setTexto(e.target.value); setEstado(""); }} onBlur={salvar} maxLength={500} rows={3}
      placeholder="Ex.: prefere degradê alto" className="min-h-[84px] resize-none rounded-sm border border-line bg-surface p-4 text-body text-text transition placeholder:text-text-3 hover:border-border-strong focus:border-brand focus:shadow-[0_0_0_3px_rgba(196,137,74,0.18)]" />
    <p role="status" aria-live="polite" className={"min-h-4 text-caption " + (estado === "erro" ? "text-error" : estado === "salvo" ? "text-ok" : "text-text-3")}>
      {estado === "salvando" ? "Salvando…" : estado === "salvo" ? "Salvo ✓" : estado === "erro" ? "Não salvou. Tente de novo." : ""}</p>
  </div>;
}

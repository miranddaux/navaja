import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/PageHeader";
import { FluxoRosto } from "./fluxo";

export const metadata = { title: "Sugestão por rosto · Navaja" };

export default function Rosto() {
  return <Suspense fallback={<main className="flex-1" />}><Conteudo /></Suspense>;
}

async function Conteudo() {
  const db = await createClient();
  const { data: loja } = await db.from("barbershops").select("id, precos_estilos(style_id, preco)").maybeSingle();
  if (!loja) redirect("/barbearia/nova");
  const { data: servicos } = await db.from("agenda_services").select("id, style_id, price").eq("shop_id", loja.id).eq("active", true).not("style_id", "is", null);
  // Catálogo único: o preço do serviço ligado ao estilo vale mais que a tabela antiga de preços.
  const precos: Record<string, number> = Object.fromEntries((loja.precos_estilos ?? []).map((p) => [p.style_id, Number(p.preco)]));
  for (const s of servicos ?? []) if (s.style_id && s.price !== null) precos[s.style_id] = Number(s.price);
  const servicoDoEstilo = Object.fromEntries((servicos ?? []).map((s) => [s.style_id as string, s.id as string]));
  return <main className="agenda-page max-w-md">
    <PageHeader titulo="Sugestão por rosto" voltar="/fim-de-ano" />
    <FluxoRosto precos={precos} servicoDoEstilo={servicoDoEstilo} />
  </main>;
}

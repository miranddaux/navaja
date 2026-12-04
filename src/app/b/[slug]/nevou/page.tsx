import { Suspense } from "react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import FluxoNevou from "./fluxo";
import Vitrine from "./vitrine";
import { PROVA_IA } from "@/lib/recursos";
import { AgendaIndisponivel } from "@/components/AgendaIndisponivel";

export default function NevouPage(props: PageProps<"/b/[slug]/nevou">) {
  return (
    <Suspense fallback={<main className="flex-1" />}>
      <Conteudo params={props.params} />
    </Suspense>
  );
}

async function Conteudo({ params }: { params: PageProps<"/b/[slug]/nevou">["params"] }) {
  const { slug } = await params;
  const supabase = await createClient();
  const [{ data }, ativa] = await Promise.all([
    supabase.rpc("barbearia_publica", { p_slug: slug }),
    supabase.rpc("barbearia_ativa", { p_slug: slug }),
  ]);
  const b = data?.[0];
  if (!b) notFound();
  if (ativa.data === false) return <AgendaIndisponivel nome={b.name} whatsapp={b.whatsapp} />;
  // Catálogo único: o preço do serviço ligado ao estilo vale mais que a tabela antiga de preços.
  const precos = { ...((b.precos ?? {}) as Record<string, number>) };
  const { data: cat } = await supabase.rpc("agenda_catalog", { p_slug: slug }).maybeSingle<{ services: { style_id: string | null; price: number | string | null }[] }>();
  for (const s of cat?.services ?? []) if (s.style_id && s.price != null) precos[s.style_id] = Number(s.price);
  if (!PROVA_IA) return <Vitrine slug={slug} nome={b.name} precos={precos} whatsapp={b.whatsapp} />;
  return <FluxoNevou slug={slug} nome={b.name} precos={precos} whatsapp={b.whatsapp} />;
}

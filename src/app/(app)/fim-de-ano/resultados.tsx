import QRCode from "qrcode";
import { PainelView } from "@/components/PainelView";
import { createClient } from "@/lib/supabase/server";

// Resultados da prova virtual: créditos, QR da barbearia e interessados.
export async function Resultados({ nome, slug, precos }: { nome: string; slug: string; precos: Record<string, number> }) {
  const supabase = await createClient();
  const { data: b } = await supabase.from("barbershops").select("credit_wallets(balance, quota)").maybeSingle();
  const w = Array.isArray(b?.credit_wallets) ? b?.credit_wallets[0] : b?.credit_wallets;

  const { data: ger } = await supabase
    .from("generations")
    .select("id, nome, whatsapp, style_id, quer, source, created_at")
    .eq("status", "done")
    .order("created_at", { ascending: false })
    .limit(200);
  const lista = ger ?? [];

  const { data: semFoto } = await supabase
    .from("interessados")
    .select("id, nome, whatsapp, style_id, quer, created_at")
    .order("created_at", { ascending: false })
    .limit(200);
  const leads = [
    ...lista.filter((g) => g.source === "qr"),
    ...(semFoto ?? []).map((i) => ({ ...i, semFoto: true })),
  ].sort((a, b) => b.created_at.localeCompare(a.created_at));

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "";
  const qr = await QRCode.toString(`${siteUrl}/b/${slug}/nevou`, { type: "svg", margin: 0, errorCorrectionLevel: "H", color: { dark: "#0a0a0a", light: "#ffffff" } });

  return <PainelView qr={qr} nome={nome} slug={slug} precos={precos} saldo={w?.balance ?? 0} cota={w?.quota ?? 0} siteUrl={siteUrl} simulacoes={lista.length} leads={leads} />;
}

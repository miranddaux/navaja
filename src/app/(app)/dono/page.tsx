import { Suspense } from "react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DonoView } from "@/components/DonoView";
import type { AssinaturaDono, PainelDono } from "@/lib/dono";
import { Assinaturas } from "./assinaturas";

export const metadata = { title: "Painel do dono · Navaja" };

export default function DonoPage() {
  return (
    <Suspense fallback={<main className="flex-1" />}>
      <Dono />
    </Suspense>
  );
}

async function Dono() {
  const supabase = await createClient();
  const { data: ehDono } = await supabase.rpc("eh_dono");
  if (!ehDono) notFound(); // quem não é dono nem descobre que a página existe
  // O painel cresce por seções: cada área nova (assinaturas, suporte, métricas...) vira um componente aqui.
  const [{ data, error }, assin] = await Promise.all([supabase.rpc("painel_dono"), supabase.rpc("dono_assinaturas")]);
  if (error || !data) throw new Error("Não foi possível carregar o painel do dono.");
  return (
    <DonoView d={data as PainelDono}>
      <Assinaturas lista={(assin.data ?? []) as AssinaturaDono[]} />
    </DonoView>
  );
}

import "server-only";
import { redirect, notFound } from "next/navigation";
import { cache } from "react";
import { createClient, sessao } from "./supabase/server";
import type { Catalog } from "./agenda";

/** A barbearia de quem está logado. Uma consulta por requisição (login local + 1 ida ao banco). */
export const ownShop = cache(async () => {
  const { db, userId } = await sessao();
  if (!userId) redirect("/login");
  const { data: shop, error } = await db
    .from("barbershops")
    .select("id,name,slug,logo_url,created_at,pago_ate")
    .eq("owner_id", userId)
    .maybeSingle();
  if (error) throw new Error("Falha ao consultar barbearia");
  if (!shop) redirect("/barbearia/nova");
  return { db, shop };
});

export async function catalog(slug: string): Promise<Catalog> {
  if (!/^[a-z0-9-]{3,40}$/.test(slug)) notFound();
  const db = await createClient();
  const { data, error } = await db.rpc("agenda_catalog", { p_slug: slug }).maybeSingle<Catalog>();
  if (error) throw new Error("Falha ao consultar serviços");
  if (!data) notFound();
  return data;
}

/** Foto da barbearia para a página pública (vem da função pública da prova virtual). */
export async function logoPublico(slug: string): Promise<string | null> {
  if (!/^[a-z0-9-]{3,40}$/.test(slug)) return null;
  const db = await createClient();
  const { data } = await db.rpc("barbearia_publica", { p_slug: slug }).maybeSingle<{ logo_url: string | null }>();
  return data?.logo_url ?? null;
}

/** A agenda pública está liberada (teste de 30 dias ou pagamento em dia)? Em erro, deixa liberado. */
export async function barbeariaAtiva(slug: string): Promise<boolean> {
  const db = await createClient();
  const { data, error } = await db.rpc("barbearia_ativa", { p_slug: slug });
  return error ? true : data !== false;
}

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
    .select("id,name,slug")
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

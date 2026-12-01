import "server-only";
import { redirect, notFound } from "next/navigation";
import { createClient } from "./supabase/server";
import type { Catalog } from "./agenda";

export async function ownShop() {
  const db = await createClient();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) redirect("/login");
  const { data: shop, error } = await db
    .from("barbershops")
    .select("id,name,slug")
    .eq("owner_id", user.id)
    .maybeSingle();
  if (error) throw new Error("Falha ao consultar barbearia");
  if (!shop) redirect("/barbearia/nova");
  return { db, shop };
}

export async function catalog(slug: string): Promise<Catalog> {
  if (!/^[a-z0-9-]{3,40}$/.test(slug)) notFound();
  const db = await createClient();
  const { data, error } = await db.rpc("agenda_catalog", { p_slug: slug }).maybeSingle<Catalog>();
  if (error) throw new Error("Falha ao consultar serviços");
  if (!data) notFound();
  return data;
}

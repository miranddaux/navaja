"use server";

import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";

export type EstadoForm = { erro?: string };

// A validação final é SEMPRE refeita no servidor (a do navegador é só conforto).
export async function criarBarbearia(_: EstadoForm, formData: FormData): Promise<EstadoForm> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const name = String(formData.get("name") ?? "").trim();
  const slug = String(formData.get("slug") ?? "").trim().toLowerCase();
  const whatsapp = String(formData.get("whatsapp") ?? "").replace(/\D/g, "");
  if (name.length < 2 || name.length > 80) return { erro: "Digite o nome da barbearia." };
  if (!/^[a-z0-9-]{3,40}$/.test(slug)) return { erro: "O endereço do link tem caracteres inválidos." };
  if (!/^[0-9]{10,11}$/.test(whatsapp)) return { erro: "Confira o WhatsApp com DDD." };

  // Foto opcional: só aceitamos endereço da nossa própria pasta pública, dentro da pasta do usuário.
  const foto = String(formData.get("foto") ?? "");
  const prefixoFoto = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/barbearia/${user.id}/`;
  const logo_url = foto.startsWith(prefixoFoto) && foto.length < 400 ? foto : null;

  // Indicação: cookie do link ?indicacao=<slug>. O banco descarta se a barbearia não existir ou for a própria.
  const ind = (await cookies()).get("navaja_ind")?.value ?? "";
  const indicado_por_slug = /^[a-z0-9-]{3,40}$/.test(ind) && ind !== slug ? ind : null;

  const { data: nova, error } = await supabase
    .from("barbershops")
    .insert({ owner_id: user.id, name, slug, whatsapp: `55${whatsapp}`, logo_url, indicado_por_slug })
    .select("id")
    .single();
  if (error || !nova) {
    return { erro: error?.code === "23505" ? "Esse endereço acabou de ser usado. Escolha outro." : "Não foi possível criar. Tente de novo." };
  }

  // Agenda pré-configurada (opcional). A barbearia já existe: se algo aqui falhar, a pessoa ajusta em Configurações.
  try { await preConfigurar(supabase, nova.id, String(formData.get("pre") ?? "")); } catch { /* segue para a agenda */ }
  redirect("/agenda");
}

const hora = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

async function preConfigurar(supabase: Awaited<ReturnType<typeof createClient>>, shopId: string, bruto: string) {
  if (!bruto || bruto.length > 4000) return;
  const pre = JSON.parse(bruto) as { horarios?: unknown; servicos?: unknown };
  const vistos = new Set<number>();
  const horarios = (Array.isArray(pre.horarios) ? pre.horarios : []).flatMap((h: { weekday?: unknown; opens?: unknown; closes?: unknown }) => {
    const weekday = Number(h?.weekday);
    if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6 || vistos.has(weekday)) return [];
    if (typeof h.opens !== "string" || typeof h.closes !== "string" || !hora.test(h.opens) || !hora.test(h.closes) || h.closes <= h.opens) return [];
    vistos.add(weekday);
    return [{ weekday, opens: h.opens, closes: h.closes }];
  });
  // Em paralelo: expediente e serviços não dependem um do outro (1 ida ao banco em vez de 2).
  const tarefas: PromiseLike<unknown>[] = [];
  if (horarios.length) tarefas.push(supabase.rpc("agenda_set_week", { p_shop: shopId, p_days: horarios }));
  const servicos = (Array.isArray(pre.servicos) ? pre.servicos : []).slice(0, 8).flatMap((s: { name?: unknown; minutes?: unknown; price?: unknown }) => {
    const name = String(s?.name ?? "").trim();
    const minutes = Number(s?.minutes);
    const price = s?.price === null || s?.price === undefined ? null : Number(s.price);
    if (name.length < 2 || name.length > 80 || !Number.isInteger(minutes) || minutes < 5 || minutes > 480) return [];
    if (price !== null && !(price >= 0 && price <= 99999)) return [];
    return [{ shop_id: shopId, name, minutes, price, active: true }];
  });
  if (servicos.length) tarefas.push(supabase.from("agenda_services").insert(servicos));
  await Promise.all(tarefas);
}

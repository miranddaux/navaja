"use server";

import { redirect } from "next/navigation";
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

  const { data: nova, error } = await supabase
    .from("barbershops")
    .insert({ owner_id: user.id, name, slug, whatsapp: `55${whatsapp}`, logo_url })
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
  const pre = JSON.parse(bruto) as { dias?: unknown; abre?: unknown; fecha?: unknown; servicos?: unknown };
  const dias = Array.isArray(pre.dias) ? [...new Set(pre.dias.filter((d): d is number => Number.isInteger(d) && d >= 0 && d <= 6))] : [];
  if (dias.length && typeof pre.abre === "string" && typeof pre.fecha === "string" && hora.test(pre.abre) && hora.test(pre.fecha) && pre.fecha > pre.abre) {
    await supabase.rpc("agenda_set_week", { p_shop: shopId, p_days: dias.map(weekday => ({ weekday, opens: pre.abre, closes: pre.fecha })) });
  }
  const servicos = (Array.isArray(pre.servicos) ? pre.servicos : []).slice(0, 8).flatMap((s: { name?: unknown; minutes?: unknown; price?: unknown }) => {
    const name = String(s?.name ?? "").trim();
    const minutes = Number(s?.minutes);
    const price = s?.price === null || s?.price === undefined ? null : Number(s.price);
    if (name.length < 2 || name.length > 80 || !Number.isInteger(minutes) || minutes < 5 || minutes > 480) return [];
    if (price !== null && !(price >= 0 && price <= 99999)) return [];
    return [{ shop_id: shopId, name, minutes, price, active: true }];
  });
  if (servicos.length) await supabase.from("agenda_services").insert(servicos);
}

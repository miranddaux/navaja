import { createClient } from "./supabase/client";

// Salvamentos das Configurações feitos direto do navegador para o banco (1 ida e volta).
// Quem garante a segurança é o banco: RLS só deixa mexer na própria barbearia e as
// constraints (nome, duração, preço, horário) recusam valor inválido.
export type Saved = { ok: true; id?: string } | { ok: false; error: string };
const time = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const falha = (error: string): Saved => ({ ok: false, error });
const FALHA_REDE = "Não salvou. Tente de novo.";

export async function saveService(shopId: string, input: {
  id?: string; name: string; minutes: number; price: number | null; active: boolean; style_id?: string | null;
}): Promise<Saved> {
  const name = String(input.name ?? "").trim();
  const { minutes, price } = input;
  if (name.length < 2 || name.length > 80) return falha("O nome precisa ter de 2 a 80 letras.");
  if (!Number.isInteger(minutes) || minutes < 5 || minutes > 480) return falha("A duração fica entre 5 e 480 minutos.");
  if (price !== null && !(price >= 0 && price <= 99999)) return falha("Preço inválido.");
  const style_id = input.style_id && /^[a-z0-9-]{2,40}$/.test(input.style_id) ? input.style_id : null;
  const fields = { name, minutes, price, active: !!input.active, style_id };
  const db = createClient();
  const r = input.id
    ? await db.from("agenda_services").update(fields).eq("id", input.id).select("id").single()
    : await db.from("agenda_services").insert({ ...fields, shop_id: shopId }).select("id").single();
  return r.error ? falha(FALHA_REDE) : { ok: true, id: r.data.id };
}

/** opens/closes nulos = dia fechado. */
export async function saveDay(shopId: string, input: { weekday: number; opens: string | null; closes: string | null }): Promise<Saved> {
  const { weekday, opens, closes } = input;
  if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6) return falha("Dia inválido.");
  const db = createClient();
  if (opens === null || closes === null) {
    const { error } = await db.from("agenda_hours").delete().eq("shop_id", shopId).eq("weekday", weekday);
    return error ? falha(FALHA_REDE) : { ok: true };
  }
  if (!time.test(opens) || !time.test(closes) || closes <= opens) return falha("Feche depois de abrir.");
  const { error } = await db.rpc("agenda_set_hours", { p_shop: shopId, p_weekday: weekday, p_opens: opens, p_closes: closes });
  return error ? falha(FALHA_REDE) : { ok: true };
}

/** Segunda a sábado no mesmo horário; domingo fechado. Uma transação só. */
export async function applyDefaultWeek(shopId: string, opens: string, closes: string): Promise<Saved> {
  if (!time.test(opens) || !time.test(closes) || closes <= opens) return falha("Horário inválido.");
  const days = [1, 2, 3, 4, 5, 6].map((weekday) => ({ weekday, opens, closes }));
  const { error } = await createClient().rpc("agenda_set_week", { p_shop: shopId, p_days: days });
  return error ? falha(FALHA_REDE) : { ok: true };
}

/** Foto da barbearia (endereço público do Storage) ou null para remover. O RLS só deixa mexer na própria barbearia. */
export async function saveLogo(shopId: string, url: string | null): Promise<Saved> {
  if (url !== null && (url.length > 400 || !/^https:\/\//.test(url))) return falha("Endereço de foto inválido.");
  const { error } = await createClient().from("barbershops").update({ logo_url: url }).eq("id", shopId);
  return error ? falha(FALHA_REDE) : { ok: true };
}

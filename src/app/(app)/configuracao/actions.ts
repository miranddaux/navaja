"use server";
import { ownShop } from "@/lib/agenda-server";

export type Saved = { ok: true; id?: string } | { ok: false; error: string };
const time = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const falha = (error: string): Saved => ({ ok: false, error });

export async function saveService(input: {
  id?: string;
  name: string;
  minutes: number;
  price: number | null;
  active: boolean;
  style_id?: string | null;
}): Promise<Saved> {
  const { db, shop } = await ownShop();
  const name = String(input.name ?? "").trim();
  const { minutes, price } = input;
  if (name.length < 2 || name.length > 80) return falha("O nome precisa ter de 2 a 80 letras.");
  if (!Number.isInteger(minutes) || minutes < 5 || minutes > 480) return falha("A duração fica entre 5 e 480 minutos.");
  if (price !== null && (typeof price !== "number" || !(price >= 0 && price <= 99999))) return falha("Preço inválido.");
  const style_id = input.style_id && /^[a-z0-9-]{2,40}$/.test(input.style_id) ? input.style_id : null;
  const fields = { name, minutes, price, active: !!input.active, style_id };
  if (input.id) {
    const r = await db.from("agenda_services").update(fields).eq("shop_id", shop.id).eq("id", input.id).select("id").single();
    return r.error ? falha("Não salvou. Tente de novo.") : { ok: true, id: r.data.id };
  }
  const r = await db.from("agenda_services").insert({ ...fields, shop_id: shop.id }).select("id").single();
  return r.error ? falha("Não salvou. Tente de novo.") : { ok: true, id: r.data.id };
}

/** opens/closes nulos = dia fechado. */
export async function saveDay(input: { weekday: number; opens: string | null; closes: string | null }): Promise<Saved> {
  const { db, shop } = await ownShop();
  const { weekday, opens, closes } = input;
  if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6) return falha("Dia inválido.");
  if (opens === null || closes === null) {
    const { error } = await db.from("agenda_hours").delete().eq("shop_id", shop.id).eq("weekday", weekday);
    return error ? falha("Não salvou. Tente de novo.") : { ok: true };
  }
  if (!time.test(opens) || !time.test(closes) || closes <= opens) return falha("Feche depois de abrir.");
  const { error } = await db.rpc("agenda_set_hours", { p_shop: shop.id, p_weekday: weekday, p_opens: opens, p_closes: closes });
  return error ? falha("Não salvou. Tente de novo.") : { ok: true };
}

/** Segunda a sábado no mesmo horário; domingo fechado. Uma transação só. */
export async function applyDefaultWeek(opens: string, closes: string): Promise<Saved> {
  const { db, shop } = await ownShop();
  if (!time.test(opens) || !time.test(closes) || closes <= opens) return falha("Horário inválido.");
  const days = [1, 2, 3, 4, 5, 6].map(weekday => ({ weekday, opens, closes }));
  const { error } = await db.rpc("agenda_set_week", { p_shop: shop.id, p_days: days });
  return error ? falha("Não salvou. Tente de novo.") : { ok: true };
}

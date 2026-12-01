"use server";
import { revalidatePath } from "next/cache";
import { ownShop } from "@/lib/agenda-server";

export async function saveService(_: string, form: FormData) {
  const { db, shop } = await ownShop();
  const name = String(form.get("name") ?? "").trim();
  const minutes = Number(form.get("minutes"));
  if (name.length < 2 || name.length > 80 || !Number.isInteger(minutes) || minutes < 5 || minutes > 480)
    return "Informe um nome e uma duração entre 5 e 480 minutos.";
  const fields = { name, minutes, active: form.get("active") === "on" };
  const id = form.get("id");
  const result = id
    ? await db.from("agenda_services").update(fields).eq("shop_id", shop.id).eq("id", id).select("id").single()
    : await db.from("agenda_services").insert({ ...fields, shop_id: shop.id });
  if (result.error) return "Falha ao salvar o serviço. Tente novamente.";
  revalidatePath("/configuracao");
  return "Serviço salvo.";
}

export async function saveHours(_: string, form: FormData) {
  const { db, shop } = await ownShop();
  const weekday = Number(form.get("weekday"));
  const opens = String(form.get("opens") ?? "");
  const closes = String(form.get("closes") ?? "");
  const closed = form.get("closed") === "on";
  const time = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
  if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6 ||
    (!closed && (!time.test(opens) || !time.test(closes) || closes <= opens)))
    return "Confira o dia e os horários de abertura e fechamento.";
  const { error } = closed
    ? await db.from("agenda_hours").delete().eq("shop_id", shop.id).eq("weekday", weekday)
    : await db.rpc("agenda_set_hours", { p_shop: shop.id, p_weekday: weekday, p_opens: opens, p_closes: closes });
  if (error) return "Falha ao salvar o expediente. Tente novamente.";
  revalidatePath("/configuracao");
  return "Expediente salvo.";
}

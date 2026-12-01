export const zone = "America/Sao_Paulo";
export const weekdays = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
export type Service = { id: string; name: string; minutes: number; price?: number | null; style_id?: string | null };
export type Catalog = { shop_name: string; whatsapp: string; services: Service[] };
export const clock = (instant: string) =>
  new Intl.DateTimeFormat("pt-BR", {
    timeZone: zone,
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(instant));

export function dayInShop(instant = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(instant);
}
export function offsetDay(day: string, days: number) {
  const date = new Date(day + "T12:00:00Z");
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
export function validDay(day: unknown): day is string {
  return (
    typeof day === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(day) &&
    Number.isFinite(Date.parse(day)) &&
    offsetDay(day, 0) === day &&
    day >= "2000-01-01" &&
    day <= "2100-12-31"
  );
}
export const dateLabel = (instant: string) =>
  new Intl.DateTimeFormat("pt-BR", {
    timeZone: zone,
    dateStyle: "long",
    timeStyle: "short",
  }).format(new Date(instant));

/** "terça-feira, 2 de dezembro" (dia já no fuso de Brasília). */
export function dayLabel(day: string) {
  const t = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" }).format(new Date(day + "T12:00:00Z"));
  return t.charAt(0).toUpperCase() + t.slice(1);
}

export const brl = (value: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: value % 1 ? 2 : 0 }).format(value);

/** "45", "45,5" ou "R$ 45,50" → 45 | 45.5 | 45.5. Vazio → null. Inválido → undefined. */
export function parsePrice(text: string): number | null | undefined {
  const t = text.replace(/R\$|\s/g, "").replace(",", ".");
  if (t === "") return null;
  if (!/^\d{1,5}(\.\d{1,2})?$/.test(t)) return undefined;
  return Number(t);
}

export const DEFAULT_OPENS = "09:00";
export const DEFAULT_CLOSES = "19:00";

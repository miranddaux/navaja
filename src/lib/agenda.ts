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

export const weekdayShort = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const monthNames = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
const dow = (day: string) => new Date(day + "T12:00:00Z").getUTCDay();

/** Domingo a sábado da semana que contém `day`. */
export function weekOf(day: string) {
  const start = offsetDay(day, -dow(day));
  return Array.from({ length: 7 }, (_, i) => offsetDay(start, i));
}
export const dayNumber = (day: string) => Number(day.slice(8, 10));
export const monthOf = (day: string) => day.slice(0, 7);
export const monthTitle = (month: string) => `${monthNames[Number(month.slice(5, 7)) - 1]} ${month.slice(0, 4)}`;
export function addMonths(month: string, n: number) {
  const total = Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1 + n;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}`;
}
/** Grade do mês, segunda a domingo (como no Figma), completando com dias dos meses vizinhos. */
export function monthGrid(month: string) {
  const first = month + "-01";
  const lead = (dow(first) + 6) % 7;
  const start = offsetDay(first, -lead);
  const days = Array.from({ length: 42 }, (_, i) => offsetDay(start, i));
  const rows = [0, 1, 2, 3, 4, 5].map(r => days.slice(r * 7, r * 7 + 7)).filter((row, i) => i < 5 || row.some(d => monthOf(d) === month));
  return rows;
}
/** Dia da semana (0 = domingo) de uma data AAAA-MM-DD. */
export const weekdayOf = dow;

/** Brasil não tem horário de verão desde 2019: o fuso de Brasília é sempre -03:00. */
export const toInstant = (day: string, time: string) => new Date(`${day}T${time}:00-03:00`).toISOString();
export const timeOf = (instant: string) => clock(instant);
export const hourOf = (instant: string) => Number(clock(instant).slice(0, 2));
export const initials = (name: string) =>
  name.trim().split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase() ?? "").join("");

export type Booking = {
  id: string; starts_at: string; ends_at: string; service_id: string; service_name: string;
  customer_name: string; phone: string | null; cancelled_at: string | null;
  completed_at: string | null; no_show_at: string | null; notes: string | null; price: number | string | null;
};
export type Status = "confirmed" | "completed" | "no_show" | "cancelled";
export const statusOf = (b: Pick<Booking, "cancelled_at" | "completed_at" | "no_show_at">): Status =>
  b.cancelled_at ? "cancelled" : b.completed_at ? "completed" : b.no_show_at ? "no_show" : "confirmed";
export const statusLabel: Record<Status, string> = { confirmed: "Confirmado", completed: "Concluído", no_show: "Não compareceu", cancelled: "Cancelado" };
/** Passou do horário e ninguém marcou concluído/falta: precisa de atenção. */
export const needsAttention = (b: Booking, now = Date.now()) => statusOf(b) === "confirmed" && Date.parse(b.starts_at) <= now;

export const brlFull = (value: number | string | null | undefined) =>
  value === null || value === undefined || value === "" ? "—" : new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(value));

/** "Terça, 29 abr" */
export function shortDate(day: string) {
  const parts = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", weekday: "long", day: "numeric", month: "short" }).formatToParts(new Date(day + "T12:00:00Z"));
  const get = (t: string) => parts.find(p => p.type === t)?.value ?? "";
  const wd = get("weekday").split("-")[0];
  return `${wd.charAt(0).toUpperCase()}${wd.slice(1)}, ${get("day")} ${get("month").replace(".", "")}`;
}
/** "Hoje, 29 abril | terça-feira" */
export function headerDate(day: string, today: string) {
  const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", ...o }).format(new Date(day + "T12:00:00Z"));
  const left = `${day === today ? "Hoje, " : ""}${f({ day: "numeric", month: "long" })}`;
  return `${left} | ${f({ weekday: "long" })}`;
}

export type Chip = { label: string; tone: "ok" | "warn" | "error" | "neutral" };
/** Confirmado (futuro) · Pendente (passou e falta dar baixa) · Concluído · Não compareceu · Cancelado */
export function chipOf(b: Booking, now = Date.now()): Chip {
  const s = statusOf(b);
  if (s === "cancelled") return { label: "Cancelado", tone: "neutral" };
  if (s === "completed") return { label: "Concluído", tone: "neutral" };
  if (s === "no_show") return { label: "Não compareceu", tone: "error" };
  return needsAttention(b, now) ? { label: "Pendente", tone: "warn" } : { label: "Confirmado", tone: "ok" };
}

/** Prazo para o cliente cancelar sozinho (igual à regra do banco, migration 20261202000100). */
export const PRAZO_CANCELAR_MS = 2 * 60 * 60 * 1000;
export const podeCancelar = (startsAt: string, agora = new Date().getTime()) => Date.parse(startsAt) - agora > PRAZO_CANCELAR_MS;

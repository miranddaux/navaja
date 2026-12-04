import Link from "next/link";
import { IconPlus } from "@/components/Icons";
import { ownShop } from "@/lib/agenda-server";
import { sessao } from "@/lib/supabase/server";
import { dayInShop, headerDate, monthGrid, monthOf, offsetDay, validDay, weekOf, zone, type Booking } from "@/lib/agenda";
import { AvisoCliente } from "./aviso-cliente";
import { DayList } from "./day-list";
import { FaltaPouco } from "./falta-pouco";
import { MonthView } from "./month-view";
import { WeekStrip } from "./week-strip";

const COLUNAS = "id,starts_at,ends_at,service_id,service_name,customer_name,phone,cancelled_at,completed_at,no_show_at,notes,price";
const tag = "flex h-10 items-center rounded-full px-4 text-caption transition";

export default async function Agenda({ searchParams }: PageProps<"/agenda">) {
  const { db } = await sessao();
  const { dia, vista, aviso, id: avisoId } = await searchParams;
  const today = dayInShop();
  const day = validDay(dia) ? dia : today;
  const mes = vista === "mes";
  // Uma consulta só: a semana (faixa de dias) ou as 5–6 semanas do mês.
  const grid = mes ? monthGrid(monthOf(day)) : null;
  const from = grid ? grid[0][0] : weekOf(day)[0];
  const to = offsetDay(grid ? grid[grid.length - 1][6] : weekOf(day)[6], 1);
  // Tudo em paralelo (1 ida ao banco): o RLS já limita as linhas à barbearia de quem está logado.
  const querAviso = (aviso === "alterado" || aviso === "cancelado") && typeof avisoId === "string" && /^[0-9a-f-]{36}$/.test(avisoId);
  const [{ shop }, bookings, hours, ativos, avisado] = await Promise.all([
    ownShop(),
    db.from("agenda_bookings").select(COLUNAS)
      .gte("starts_at", `${from} 00:00 ${zone}`).lt("starts_at", `${to} 00:00 ${zone}`).order("starts_at").returns<Booking[]>(),
    db.from("agenda_hours").select("weekday,opens,closes"),
    db.from("agenda_services").select("id", { count: "exact", head: true }).eq("active", true),
    querAviso ? db.from("agenda_bookings").select(COLUNAS).eq("id", avisoId).maybeSingle<Booking>() : Promise.resolve(null),
  ]);
  if (bookings.error || hours.error || ativos.error) throw new Error("Falha ao consultar agenda");
  const dow = new Date(day + "T12:00:00Z").getUTCDay();
  const h = hours.data.find(x => x.weekday === dow);
  const doDia = bookings.data.filter(b => new Intl.DateTimeFormat("en-CA", { timeZone: zone }).format(new Date(b.starts_at)) === day);
  const busy = new Set(bookings.data.filter(b => !b.cancelled_at).map(b => new Intl.DateTimeFormat("en-CA", { timeZone: zone }).format(new Date(b.starts_at))));
  const novo = `/agenda/nova?dia=${day}`;

  return <main className="agenda-page max-w-md">
    <h1 className="sr-only">Agenda</h1>
    <header className="flex flex-col gap-6">
      <Link href="/configuracao" aria-label={`${shop.name}: abrir configurações`} className="flex items-center gap-4 rounded-md transition active:opacity-80">
        {shop.logo_url
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={shop.logo_url} alt="" className="size-10 shrink-0 rounded-full border border-line object-cover" />
          : <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-xs border border-line bg-surface text-h4 text-text-2">{shop.name.trim()[0]?.toUpperCase()}</span>}
        <span className="flex min-w-0 flex-col gap-1">
          <span className="truncate text-h3 font-medium">{shop.name}</span>
          <span className="text-body text-text-2">{headerDate(day, today)}</span>
        </span>
      </Link>
      {!mes && <WeekStrip day={day} today={today} busy={busy} />}
    </header>

    {avisado?.data && avisado.data.phone && (aviso === "cancelado") === !!avisado.data.cancelled_at && <AvisoCliente b={avisado.data} tipo={aviso as "alterado" | "cancelado"} shop={shop.name} voltar={`/agenda?dia=${day}${mes ? "&vista=mes" : ""}`} />}

    {(!ativos.count || !hours.data.length) && <FaltaPouco temServico={!!ativos.count} temExpediente={hours.data.length > 0} />}

    <div role="group" aria-label="Modo de visualização" className="mx-auto flex gap-4 rounded-full border border-line bg-surface p-2">
      <Link href={`/agenda?dia=${mes ? day : today}`} aria-current={!mes ? "page" : undefined}
        className={`${tag} ${!mes ? "border border-brand-pressed bg-brand text-bg" : "text-text-2 hover:text-text"}`}>Hoje</Link>
      <Link href={`/agenda?vista=mes&dia=${day}`} aria-current={mes ? "page" : undefined}
        className={`${tag} ${mes ? "border border-brand-pressed bg-brand text-bg" : "text-text-2 hover:text-text"}`}>Mês</Link>
    </div>

    {mes
      ? <MonthView shopName={shop.name} day={day} today={today} bookings={bookings.data} openDays={new Set(hours.data.map(x => x.weekday))} />
      : <DayList shopName={shop.name} day={day} items={doDia} isToday={day === today}
        opens={h ? Number(h.opens.slice(0, 2)) : null} closes={h ? Math.ceil(Number(h.closes.slice(0, 2)) + Number(h.closes.slice(3, 5)) / 60) : null} />}

    <div className="pointer-events-none sticky bottom-[calc(104px+env(safe-area-inset-bottom))] z-10 flex justify-end md:bottom-8">
      <Link href={novo} aria-label="Novo agendamento"
        className="pointer-events-auto relative flex size-[52px] items-center justify-center rounded-full border border-brand-pressed bg-brand text-bg shadow-[0_8px_16px_rgba(0,0,0,0.64)] transition hover:brightness-110 active:scale-95">
        <IconPlus />
      </Link>
    </div>
  </main>;
}

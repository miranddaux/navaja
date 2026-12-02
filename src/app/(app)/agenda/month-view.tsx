import Link from "next/link";
import { IconChevron } from "@/components/Icons";
import { StatusChip } from "@/components/agenda/ui";
import { CartaoAgendamento } from "@/components/agenda/AgendamentoSheet";
import { ButtonLink } from "@/components/Button";
import { addMonths, clock, dayLabel, dayNumber, monthGrid, monthOf, monthTitle, needsAttention, weekdayOf, type Booking } from "@/lib/agenda";

const cab = ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"];
const seta = "flex size-[44px] items-center justify-center rounded-md border border-line bg-surface text-text transition hover:bg-surface-3 active:scale-95";

// Calendário mensal do Figma: pontos por dia (verde = marcado, laranja = passou e falta dar baixa),
// dias sem expediente riscados, dia selecionado em caramelo.
export function MonthView({ shopName, day, today, bookings, openDays }: { shopName: string; day: string; today: string; bookings: Booking[]; openDays: Set<number> }) {
  const month = monthOf(day);
  const byDay = new Map<string, Booking[]>();
  for (const b of bookings) {
    const d = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date(b.starts_at));
    byDay.set(d, [...(byDay.get(d) ?? []), b]);
  }
  const now = new Date().getTime();
  const prev = addMonths(month, -1), next = addMonths(month, 1);
  return <section aria-label={`Calendário de ${monthTitle(month)}`} className="flex flex-col gap-4">
    <div className="flex items-center justify-between">
      <Link href={`/agenda?vista=mes&dia=${prev}-01`} aria-label="Mês anterior" className={seta}><IconChevron dir="left" /></Link>
      <h2 className="text-h3">{monthTitle(month)}</h2>
      <Link href={`/agenda?vista=mes&dia=${next}-01`} aria-label="Próximo mês" className={seta}><IconChevron dir="right" /></Link>
    </div>
    <div className="grid grid-cols-7 text-center text-label uppercase text-text-2" aria-hidden>{cab.map(c => <span key={c}>{c}</span>)}</div>
    <div className="flex flex-col gap-4">
      {monthGrid(month).map(row => <div key={row[0]} className="grid grid-cols-7">
        {row.map(d => {
          const mine = monthOf(d) === month;
          const items = (byDay.get(d) ?? []).filter(b => !b.cancelled_at);
          const sel = d === day;
          const closed = !openDays.has(weekdayOf(d));
          return <Link key={d} href={`/agenda?vista=mes&dia=${d}`} aria-current={sel ? "date" : undefined}
            aria-label={`${dayNumber(d)}${d === today ? ", hoje" : ""}${items.length ? `, ${items.length} ${items.length === 1 ? "agendamento" : "agendamentos"}` : ""}${closed ? ", sem expediente" : ""}`}
            className="flex h-[52px] flex-col items-center justify-start gap-2 rounded-sm pt-0.5 transition active:scale-95">
            <span className={"flex size-[30px] items-center justify-center rounded-sm text-body " +
              (sel ? "bg-brand font-bold text-bg"
                : !mine ? "text-text-off"
                  : closed ? "text-text-off line-through"
                    : items.length || d === today ? "text-text" : "text-text-2") + (d === today && !sel ? " ring-1 ring-text-3" : "")}>{dayNumber(d)}</span>
            <span aria-hidden className="flex h-1 gap-1">
              {mine && items.slice(0, 3).map(b => <span key={b.id} className={"size-1 rounded-full " + (needsAttention(b, now) ? "bg-warn" : "bg-ok")} />)}
            </span>
          </Link>;
        })}
      </div>)}
    </div>
    <p className="flex flex-wrap items-center gap-4 text-caption text-text-2">
      <span className="flex items-center gap-2"><span aria-hidden className="size-1.5 rounded-full bg-ok" />Marcado</span>
      <span className="flex items-center gap-2"><span aria-hidden className="size-1.5 rounded-full bg-warn" />Falta dar baixa</span>
      <span className="line-through">Sem expediente</span>
    </p>
    <DiaSelecionado shopName={shopName} day={day} items={(byDay.get(day) ?? []).slice().sort((a, b) => a.starts_at.localeCompare(b.starts_at))} />
  </section>;
}

// Toque no dia = a lista do dia aparece aqui embaixo, sem trocar de tela: todos os clientes do dia, em ordem.
function DiaSelecionado({ shopName, day, items }: { shopName: string; day: string; items: Booking[] }) {
  const ativos = items.filter(b => !b.cancelled_at).length;
  return <section aria-label={`Agendamentos de ${dayLabel(day)}`} className="flex flex-col gap-4 border-t border-line pt-6">
    <div className="flex flex-col gap-1">
      <h3 className="text-h4">{dayLabel(day)}</h3>
      <p className="text-body-sm text-text-2">{ativos ? `${ativos} ${ativos === 1 ? "agendamento" : "agendamentos"}` : "Nenhum agendamento"}</p>
    </div>
    {items.length > 0 && <ul className="flex flex-col gap-2">
      {items.map(b => <li key={b.id}>{b.cancelled_at
        ? <Link href={`/agenda/${b.id}`} className="flex min-h-[64px] items-center justify-between gap-2 rounded-sm border border-dashed border-line bg-surface px-4 py-3 opacity-70 transition hover:opacity-100">
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-h4 line-through">{b.customer_name}</span>
            <span className="truncate text-body-sm text-text-2">{clock(b.starts_at)}–{clock(b.ends_at)} · {b.service_name}</span>
          </span>
          <StatusChip booking={b} />
        </Link>
        : <CartaoAgendamento b={b} shopName={shopName} />}</li>)}
    </ul>}
    <div className="grid grid-cols-2 gap-2">
      <ButtonLink href={`/agenda?dia=${day}`} variant="secondary" className="w-full">Abrir o dia</ButtonLink>
      <ButtonLink href={`/agenda/nova?dia=${day}`} variant="secondary" className="w-full">Adicionar</ButtonLink>
    </div>
  </section>;
}

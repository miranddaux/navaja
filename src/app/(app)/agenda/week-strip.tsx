import Link from "next/link";
import { dayNumber, weekOf, weekdayShort } from "@/lib/agenda";

// Faixa da semana do Figma: 7 pílulas altas (Dom–Sáb), a selecionada em caramelo.
export function WeekStrip({ day, today, busy }: { day: string; today: string; busy: Set<string> }) {
  return <nav aria-label="Dias da semana" className="flex gap-2">
    {weekOf(day).map((d, i) => {
      const on = d === day;
      return <Link key={d} href={`/agenda?dia=${d}`} aria-current={on ? "date" : undefined}
        aria-label={`${weekdayShort[i]}, dia ${dayNumber(d)}${d === today ? ", hoje" : ""}${busy.has(d) ? ", com agendamentos" : ""}`}
        className={"relative flex h-[72px] min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-full border transition active:scale-95 " +
          (on ? "border-brand-pressed bg-brand text-bg" : "border-line text-text-2 hover:border-border-strong hover:bg-surface")}>
        <span className="text-body-sm">{weekdayShort[i]}</span>
        <span className={"text-caption " + (on ? "font-semibold" : d === today ? "font-semibold text-text" : "")}>{String(dayNumber(d)).padStart(2, "0")}</span>
        {busy.has(d) && !on && <span aria-hidden className="absolute bottom-2 size-1 rounded-full bg-ok" />}
      </Link>;
    })}
  </nav>;
}

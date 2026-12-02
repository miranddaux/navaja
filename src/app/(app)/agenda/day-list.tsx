import Link from "next/link";
import { Avatar, StatusChip } from "@/components/agenda/ui";
import { ButtonLink } from "@/components/Button";
import { clock, hourOf, needsAttention, type Booking } from "@/lib/agenda";
import { BaixaRapida } from "./baixa-rapida";

const hh = (h: number) => String(h).padStart(2, "0") + ":00";

// Lista por hora do Figma: rótulo da hora, cartão do cliente ou espaço tracejado "+ Adicionar horário".
export function DayList({ day, items, opens, closes, isToday }: {
  day: string; items: Booking[]; opens: number | null; closes: number | null; isToday: boolean;
}) {
  const ativos = items.filter(b => !b.cancelled_at).sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  const nowHour = Number(new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", hourCycle: "h23" }).format(new Date()));
  const cancelados = items.filter(b => b.cancelled_at).sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  const first = Math.min(opens ?? 9, ...ativos.map(b => hourOf(b.starts_at)), ...cancelados.map(b => hourOf(b.starts_at)));
  const last = Math.max((closes ?? 18) - 1, ...ativos.map(b => hourOf(b.starts_at)), ...cancelados.map(b => hourOf(b.starts_at)));
  if (opens === null && !ativos.length && !cancelados.length) return <div className="agenda-card items-center py-8 text-center">
    <h2 className="text-h4">Sem expediente neste dia</h2>
    <p className="text-body text-text-2">Se quiser atender, toque em + para marcar um horário mesmo assim.</p>
    <ButtonLink href="/configuracao" variant="ghost">Ajustar expediente</ButtonLink>
  </div>;
  const rows: React.ReactNode[] = [];
  for (let h = first; h <= last; h++) {
    const starting = ativos.filter(b => hourOf(b.starts_at) === h);
    // Hora coberta por um atendimento que começou antes (ex.: 09:30–10:15 cobre 10:00).
    const covered = ativos.some(b => hourOf(b.starts_at) < h && Date.parse(b.ends_at) > Date.parse(`${day}T${String(h).padStart(2, "0")}:00:00-03:00`));
    const canceladosAqui = cancelados.filter(b => hourOf(b.starts_at) === h);
    if (!starting.length && !canceladosAqui.length && covered) continue;
    if (!starting.length && !canceladosAqui.length && isToday && h < nowHour) continue;
    rows.push(<li key={h} className="flex flex-col gap-2">
      <p className="text-label uppercase tracking-wide text-text-3">{hh(h)}</p>
      {canceladosAqui.map(b => <Link key={b.id} href={`/agenda/${b.id}`}
        className="flex min-h-14 items-center justify-between gap-2 rounded-sm border border-dashed border-line px-4 py-2 opacity-70 transition hover:opacity-100">
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-body-sm text-text-2 line-through">{b.customer_name}</span>
          <span className="truncate text-caption text-text-3">{b.service_name} · {clock(b.starts_at)}–{clock(b.ends_at)}</span>
        </span>
        <StatusChip booking={b} />
      </Link>)}
      {starting.length ? starting.map(b => <div key={b.id} className="flex flex-col gap-2"><Link href={`/agenda/${b.id}`}
        className="flex min-h-[64px] items-center justify-between gap-2 rounded-sm border border-line bg-surface px-4 py-3 transition hover:border-border-strong active:scale-[0.99]">
        <span className="flex min-w-0 items-center gap-2">
          <Avatar name={b.customer_name} />
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-h4">{b.customer_name}</span>
            <span className="truncate text-body-sm text-text-2">{b.service_name} · {clock(b.starts_at)}–{clock(b.ends_at)}</span>
          </span>
        </span>
        <StatusChip booking={b} />
      </Link>{needsAttention(b) && <BaixaRapida id={b.id} />}</div>) : (covered ? null : <Link href={`/agenda/nova?dia=${day}&hora=${hh(h)}`}
        className="flex h-16 items-center justify-center rounded-sm border border-dashed border-line px-4 text-h4 text-brand transition hover:border-brand hover:bg-brand-subtle active:scale-[0.99]">+ Adicionar horário</Link>)}
    </li>);
  }
  return <ol className="flex flex-col gap-4" aria-label="Horários do dia">{rows}</ol>;
}

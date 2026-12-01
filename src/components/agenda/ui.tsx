import { chipOf, initials, type Booking } from "@/lib/agenda";

const TONS = {
  ok: "border-ok-line bg-ok-bg text-ok",
  warn: "border-warn-line bg-warn-bg text-warn",
  error: "border-error-line bg-error-bg text-error",
  neutral: "border-line bg-surface-3 text-text-2",
} as const;

export function StatusChip({ booking }: { booking: Booking }) {
  const c = chipOf(booking);
  return <span className={`inline-flex h-8 shrink-0 items-center rounded-full border px-3 text-caption ${TONS[c.tone]}`}>{c.label}</span>;
}

// Sem foto de cliente: iniciais num círculo neutro (cliente não tem cadastro com foto).
export function Avatar({ name, size = 40 }: { name: string; size?: 40 | 52 }) {
  return <span aria-hidden style={{ width: size, height: size }}
    className="flex shrink-0 items-center justify-center rounded-full border border-line bg-surface-3 text-card font-semibold text-text-2">{initials(name)}</span>;
}

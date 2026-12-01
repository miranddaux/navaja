"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

const seta = (d: string) => (
  <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none"><path d={d} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
);
const caixa = "relative flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-line bg-surface-3 text-text transition before:absolute before:-inset-1 before:content-[''] hover:bg-surface-4 hover:border-border-strong active:scale-95";

// Troca o dia sem botão "Ver dia": setas, calendário e "Hoje" já navegam.
export function DayNav({ day, prev, next, hoje }: { day: string; prev: string; next: string; hoje: boolean }) {
  const router = useRouter();
  return (
    <div className="flex items-center gap-2" role="group" aria-label="Escolher dia">
      <Link href={"/agenda?dia=" + prev} aria-label="Dia anterior" className={caixa}>{seta("M15 6l-6 6 6 6")}</Link>
      <input className="agenda-input !h-10 min-w-0 flex-1" type="date" aria-label="Dia da agenda" value={day}
        onChange={(e) => e.target.value && router.push("/agenda?dia=" + e.target.value)} />
      <Link href={"/agenda?dia=" + next} aria-label="Próximo dia" className={caixa}>{seta("M9 6l6 6-6 6")}</Link>
      {!hoje && <Link href="/agenda" className="relative flex h-10 shrink-0 items-center px-2 text-link-btn text-text underline underline-offset-4 decoration-text-3 hover:decoration-text before:absolute before:-inset-y-1 before:inset-x-0 before:content-['']">Hoje</Link>}
    </div>
  );
}

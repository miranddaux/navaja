"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, ButtonLink } from "../Button";
import { IconAgenda, IconClock, IconConversa, IconEstilos, IconFechar, IconLapis, IconLixeira, IconPrecos } from "../Icons";
import { useToast } from "../Toast";
import { ConfirmarCancelamento } from "./ConfirmarCancelamento";
import { StatusChip } from "./ui";
import { brlFull, clock, shortDate, statusOf, type Booking } from "@/lib/agenda";
import { createClient } from "@/lib/supabase/client";
import { waLink } from "@/lib/whatsapp";

const dia = (i: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date(i));
const icone = "flex size-10 items-center justify-center rounded-full text-text-2 transition hover:bg-surface-3 hover:text-text active:scale-95 before:absolute before:-inset-1 relative";

// Edição rápida no estilo do Google Agenda: toque no horário e aparecem os dados e as ações
// (editar, avisar no WhatsApp, cancelar). No celular sobe do rodapé; no computador fica no centro.
export function AgendamentoSheet({ b, shopName, aberto, onFechar, semDetalhes = false }: {
  b: Booking; shopName: string; aberto: boolean; onFechar: () => void; semDetalhes?: boolean;
}) {
  const router = useRouter();
  const fechar = useRef<HTMLButtonElement>(null);
  const [confirma, setConfirma] = useState(false);
  const toast = useToast();

  useEffect(() => {
    if (!aberto) return;
    const antes = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    fechar.current?.focus();
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") onFechar(); };
    document.addEventListener("keydown", tecla);
    return () => { document.removeEventListener("keydown", tecla); document.body.style.overflow = overflow; antes?.focus?.(); };
  }, [aberto, onFechar]);

  if (!aberto) return null;
  const status = statusOf(b);
  const d = dia(b.starts_at);
  const primeiro = b.customer_name.split(" ")[0];
  const ativo = status === "confirmed";

  // Rápido de verdade: o painel fecha na hora e o banco responde em segundo plano. Se falhar, avisa.
  function rodar(job: () => PromiseLike<{ error: unknown; data: unknown }>, depois?: () => void) {
    onFechar();
    Promise.resolve(job()).then(
      r => { if (r.error || !r.data) toast("Não deu certo. Atualize a tela e tente de novo.", "erro"); else { depois?.(); router.refresh(); } },
      () => toast("Confira sua conexão e tente de novo.", "erro"),
    );
  }
  // Depois de cancelar, a agenda oferece avisar o cliente no WhatsApp (se ele tiver número).
  const cancelar = () => rodar(() => createClient().rpc("agenda_owner_cancel", { p_id: b.id }), () => { if (b.phone) router.push(`/agenda?dia=${d}&aviso=cancelado&id=${b.id}`); });
  const marcar = (s: "completed" | "no_show") => rodar(() => createClient().rpc("agenda_owner_set_status", { p_id: b.id, p_status: s }));
  const comecou = Date.parse(b.starts_at) <= new Date().getTime(); // o banco só cancela horário futuro

  return <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-8">
    <div aria-hidden className="absolute inset-0 bg-black/70" onClick={onFechar} />
    <div role="dialog" aria-modal="true" aria-label={`Agendamento de ${b.customer_name}`}
      className="relative flex max-h-[90dvh] w-full max-w-md flex-col gap-4 overflow-y-auto rounded-t-lg border border-line bg-surface p-4 pb-[calc(16px+env(safe-area-inset-bottom))] shadow-[0_16px_32px_rgba(0,0,0,0.64)] md:rounded-lg">
      <div className="flex items-center justify-end gap-1">
        {ativo && <Link href={`/agenda/${b.id}/editar`} aria-label="Remarcar ou editar" title="Remarcar ou editar" className={icone}><IconLapis /></Link>}
        {b.phone && status !== "cancelled" && <a href={waLink(b.phone, `Olá, ${primeiro}! Aqui é da ${shopName}, sobre seu horário de ${shortDate(d)} às ${clock(b.starts_at)}.`)} target="_blank" rel="noreferrer"
          aria-label="Chamar no WhatsApp" title="Chamar no WhatsApp" className={icone}><IconConversa /></a>}
        {ativo && !comecou && <button type="button" onClick={() => setConfirma(true)} aria-label="Cancelar horário" title="Cancelar horário" className={icone}><IconLixeira /></button>}
        <button ref={fechar} type="button" onClick={onFechar} aria-label="Fechar" title="Fechar" className={icone}><IconFechar /></button>
      </div>

      {confirma
        ? <ConfirmarCancelamento texto="O cliente não é avisado automaticamente: depois de cancelar, você poderá avisar pelo WhatsApp." ocupado={false} onConfirmar={cancelar} onManter={() => setConfirma(false)} />
        : <>
          <div className="flex items-start justify-between gap-2">
            <Link href={`/agenda/${b.id}/cliente`} className="min-w-0 rounded-sm transition active:opacity-80">
              <h2 className="truncate text-h3 font-medium">{b.customer_name}</h2>
              <span className="text-body-sm text-text-2 underline decoration-text-3 underline-offset-4">Ver perfil do cliente</span>
            </Link>
            <StatusChip booking={b} />
          </div>
          <ul className="flex flex-col gap-2 text-body text-text-2">
            <li className="flex items-center gap-2"><span aria-hidden className="text-text-3"><IconAgenda /></span><span className="text-text">{shortDate(d)}</span></li>
            <li className="flex items-center gap-2"><span aria-hidden className="text-text-3"><IconClock /></span><span className="text-text">{clock(b.starts_at)} — {clock(b.ends_at)}</span></li>
            <li className="flex items-center gap-2"><span aria-hidden className="text-text-3"><IconEstilos /></span><span className="text-text">{b.service_name}</span></li>
            <li className="flex items-center gap-2"><span aria-hidden className="text-text-3"><IconPrecos /></span><span className="text-text">{brlFull(b.price)}</span></li>
          </ul>
          {b.notes && <p className="rounded-sm border border-line bg-surface-1 p-3 text-body-sm text-text-2">{b.notes}</p>}
          {ativo && comecou && <div className="grid grid-cols-2 gap-2">
            <Button onClick={() => marcar("completed")}>Veio</Button>
            <Button variant="danger" onClick={() => marcar("no_show")}>Faltou</Button>
          </div>}
          {!semDetalhes && <ButtonLink href={`/agenda/${b.id}`} variant="secondary" className="w-full">Abrir agendamento</ButtonLink>}
        </>}
    </div>
  </div>;
}

// Cartão da lista (dia e mês): 1 toque abre a edição rápida.
export function CartaoAgendamento({ b, shopName }: { b: Booking; shopName: string }) {
  const [aberto, setAberto] = useState(false);
  return <>
    <button type="button" onClick={() => setAberto(true)} aria-haspopup="dialog"
      className="flex min-h-[64px] w-full items-center justify-between gap-2 rounded-sm border border-line bg-surface px-4 py-3 text-left transition hover:border-border-strong active:scale-[0.99]">
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-h4">{b.customer_name}</span>
        <span className="truncate text-body-sm text-text-2">{b.service_name} · {clock(b.starts_at)}–{clock(b.ends_at)}</span>
      </span>
      <StatusChip booking={b} />
    </button>
    <AgendamentoSheet b={b} shopName={shopName} aberto={aberto} onFechar={() => setAberto(false)} />
  </>;
}

// Lápis pequeno na tela do agendamento: abre a mesma edição rápida.
export function LapisEditar({ b, shopName }: { b: Booking; shopName: string }) {
  const [aberto, setAberto] = useState(false);
  return <>
    <button type="button" onClick={() => setAberto(true)} aria-haspopup="dialog" aria-label="Editar agendamento" title="Editar"
      className="relative flex size-8 shrink-0 items-center justify-center rounded-full text-text-3 transition before:absolute before:-inset-2 hover:bg-surface-3 hover:text-text active:scale-95">
      <IconLapis tamanho={16} />
    </button>
    <AgendamentoSheet b={b} shopName={shopName} aberto={aberto} onFechar={() => setAberto(false)} semDetalhes />
  </>;
}

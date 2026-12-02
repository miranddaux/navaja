"use client";
import { useId, useState } from "react";
import { brl } from "@/lib/agenda";

export type Opcao = { id: string; name: string; minutes: number; price?: number | string | null };

const MAX_CARTOES = 6; // até aqui: cartões em 2 colunas (tudo visível, 1 toque)
const MIN_BUSCA = 9; // a partir daqui: campo de busca

const meta = (o: Opcao) => `${o.minutes} min${o.price != null && o.price !== "" ? ` · ${brl(Number(o.price))}` : ""}`;
const semAcento = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

const Marcado = () => (
  <span aria-hidden className="absolute right-3 top-3 hidden size-5 items-center justify-center rounded-full bg-brand text-bg group-has-checked:flex">
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2.5 6.2l2.3 2.3 4.7-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
  </span>
);

/**
 * Escolha do serviço, pensada para crescer:
 *  • até 6 serviços → cartões (nome, tempo e valor, 1 toque);
 *  • de 7 em diante → lista em linhas, com rolagem, e o selecionado sempre visível no resumo;
 *  • 9 ou mais → campo de busca.
 * O item escolhido tem borda e check (não depende só de cor) e texto em contraste máximo.
 */
export function ServicePicker({ opcoes, valor, onChange }: { opcoes: Opcao[]; valor: string; onChange: (id: string) => void }) {
  const [busca, setBusca] = useState("");
  const grupo = useId(); // nome único: dois seletores na mesma tela não se anulam
  const atual = opcoes.find((o) => o.id === valor);

  if (opcoes.length <= MAX_CARTOES)
    return <fieldset className="flex min-w-0 flex-col gap-2">
      <legend className="mb-2 text-card text-text">Serviço</legend>
      <div role="radiogroup" className="grid grid-cols-2 gap-2">
        {opcoes.map((o) => (
          <label key={o.id} className="group relative flex min-h-[72px] cursor-pointer flex-col justify-center gap-1 rounded-sm border border-line bg-surface py-3 pl-4 pr-10 transition hover:border-border-strong has-checked:border-brand has-checked:bg-brand-subtle has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand active:scale-[0.99]">
            <input type="radio" name={grupo} className="sr-only" checked={valor === o.id} onChange={() => onChange(o.id)} />
            <span className="text-h4 text-text">{o.name}</span>
            <span className="text-caption text-text-2 group-has-checked:text-text">{meta(o)}</span>
            <Marcado />
          </label>
        ))}
      </div>
    </fieldset>;

  const termo = semAcento(busca.trim());
  const lista = termo ? opcoes.filter((o) => semAcento(o.name).includes(termo)) : opcoes;
  return <fieldset className="flex min-w-0 flex-col gap-2">
    <legend className="mb-2 text-card text-text">Serviço</legend>
    {atual && <p className="rounded-sm border border-brand bg-brand-subtle px-4 py-3 text-body-sm text-text">
      <span className="text-text-2">Selecionado: </span><strong className="font-semibold">{atual.name}</strong> · {meta(atual)}</p>}
    {opcoes.length >= MIN_BUSCA && <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar serviço" aria-label="Buscar serviço" className="agenda-input" />}
    <div role="radiogroup" className="flex max-h-[336px] flex-col gap-2 overflow-y-auto overscroll-contain pr-1">
      {lista.map((o) => (
        <label key={o.id} className="group relative flex min-h-14 shrink-0 cursor-pointer items-center justify-between gap-4 rounded-sm border border-line bg-surface py-2 pl-4 pr-12 transition hover:border-border-strong has-checked:border-brand has-checked:bg-brand-subtle has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand active:scale-[0.99]">
          <input type="radio" name={grupo} className="sr-only" checked={valor === o.id} onChange={() => onChange(o.id)} />
          <span className="min-w-0 truncate text-h4 text-text">{o.name}</span>
          <span className="shrink-0 text-caption text-text-2 group-has-checked:text-text">{meta(o)}</span>
          <span aria-hidden className="absolute right-3 top-1/2 hidden size-5 -translate-y-1/2 items-center justify-center rounded-full bg-brand text-bg group-has-checked:flex">
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2.5 6.2l2.3 2.3 4.7-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </span>
        </label>
      ))}
      {!lista.length && <p className="px-1 py-4 text-center text-body-sm text-text-2">Nenhum serviço com esse nome.</p>}
    </div>
    <p aria-live="polite" className="text-caption text-text-3">{termo ? `${lista.length} de ${opcoes.length} serviços` : `${opcoes.length} serviços`}</p>
  </fieldset>;
}

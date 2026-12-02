"use client";
import { brl } from "@/lib/agenda";

export type Opcao = { id: string; name: string; minutes: number; price?: number | string | null };

const MAX_CARTOES = 6; // acima disso a lista vira menu suspenso (cabe mais, ocupa menos)

/**
 * Escolha do serviço. Até 6 serviços: cartões com nome, tempo e valor, 1 toque e tudo visível.
 * Mais que isso: menu suspenso, para a tela não virar uma lista enorme.
 */
export function ServicePicker({ opcoes, valor, onChange }: { opcoes: Opcao[]; valor: string; onChange: (id: string) => void }) {
  const preco = (o: Opcao) => (o.price != null && o.price !== "" ? brl(Number(o.price)) : null);
  if (opcoes.length > MAX_CARTOES)
    return <label className="agenda-label">Serviço
      <select className="agenda-input pr-10" value={valor} onChange={(e) => onChange(e.target.value)}>
        {opcoes.map((o) => <option key={o.id} value={o.id}>{o.name} · {o.minutes} min{preco(o) ? ` · ${preco(o)}` : ""}</option>)}
      </select>
    </label>;
  return <fieldset className="flex flex-col gap-2">
    <legend className="mb-2 text-card text-text">Serviço</legend>
    <div role="radiogroup" className="grid grid-cols-2 gap-2">
      {opcoes.map((o) => (
        <label key={o.id} className="relative flex min-h-[72px] cursor-pointer flex-col justify-center gap-1 rounded-sm border border-line bg-surface px-4 py-3 transition hover:border-border-strong has-checked:border-brand has-checked:bg-brand-subtle has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand active:scale-[0.99]">
          <input type="radio" name="servico" className="sr-only" checked={valor === o.id} onChange={() => onChange(o.id)} />
          <span className="text-h4">{o.name}</span>
          <span className="text-caption text-text-2">{o.minutes} min{preco(o) ? ` · ${preco(o)}` : ""}</span>
        </label>
      ))}
    </div>
  </fieldset>;
}

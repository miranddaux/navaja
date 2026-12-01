"use client";

import type { InputHTMLAttributes, ReactNode } from "react";
import type { Estado } from "@/lib/validate";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "onChange" | "value"> & {
  id: string;
  label: string;
  value: string;
  onChange: (valor: string) => void;
  /** Resultado da validação ao vivo (vazio | dica | erro | ok) */
  estado?: Estado;
  /** Texto de ajuda fixo, quando não há mensagem de validação */
  ajuda?: ReactNode;
  /** Mostra "(opcional)" ao lado do rótulo */
  opcional?: boolean;
  /** Elemento no início do campo (ex.: prefixo do link) */
  prefixo?: ReactNode;
  /** Elemento no fim do campo (ex.: spinner) */
  sufixo?: ReactNode;
};

// Campo padrão: rótulo 14/600, input 48px, texto digitado em cor primária
// (o placeholder fica em cinza para nunca parecer valor preenchido).
export function Field({ id, label, value, onChange, estado, ajuda, opcional, prefixo, sufixo, ...rest }: Props) {
  const nivel = estado?.nivel ?? "vazio";
  const msg = estado?.msg;
  const borda =
    nivel === "erro"
      ? "border-error focus-within:shadow-[0_0_0_3px_rgba(217,79,79,0.18)]"
      : nivel === "ok"
        ? "border-ok-line focus-within:border-ok focus-within:shadow-[0_0_0_3px_rgba(61,154,106,0.18)]"
        : "border-line hover:border-border-strong focus-within:border-brand focus-within:shadow-[0_0_0_3px_rgba(196,137,74,0.18)]";
  const idMsg = `${id}-msg`;

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-card text-text">
        {label}
        {opcional && <span className="ml-1 font-normal text-text-3"> (opcional)</span>}
      </label>
      <div className={`flex h-12 items-center gap-2 rounded-sm border bg-surface px-4 transition ${borda}`}>
        {prefixo && <span className="shrink-0 text-body-sm text-text-3">{prefixo}</span>}
        <input
          {...rest}
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={nivel === "erro" || undefined}
          aria-describedby={idMsg}
          className="min-w-0 flex-1 bg-transparent text-body font-medium text-text outline-none placeholder:font-normal placeholder:text-text-3"
        />
        {sufixo}
        {nivel === "ok" && !sufixo && (
          <svg aria-hidden width="20" height="20" viewBox="0 0 20 20" fill="none" className="shrink-0 text-ok">
            <path d="M4 10.5l4 4 8-9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </div>
      {/* Região "viva": leitores de tela anunciam a mensagem enquanto a pessoa digita.
          Só ocupa espaço quando há texto: assim o ritmo entre campos é sempre o mesmo. */}
      <p
        id={idMsg}
        aria-live="polite"
        className={`text-caption ${
          nivel === "erro" ? "text-error" : nivel === "ok" && msg ? "text-ok" : "text-text-2"
        } ${msg || ajuda ? "" : "hidden"}`}
      >
        {msg ?? ajuda}
      </p>
    </div>
  );
}

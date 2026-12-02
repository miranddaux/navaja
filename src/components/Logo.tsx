// Marca da Navaja: o mesmo símbolo + nome em todas as telas (nome em Big Shoulders, caixa alta, espaçado).
// Ícone da navalha: Tabler Icons "razor" (MIT, tabler.io/icons).
export function Marca({ tamanho = 24 }: { tamanho?: number }) {
  return (
    <svg aria-hidden width={tamanho} height={tamanho} viewBox="0 0 32 32" fill="none">
      <rect x="1" y="1" width="30" height="30" rx="8" fill="#111" stroke="#c4894a" strokeWidth="1.5" />
      <g transform="translate(4.96 4.96) scale(0.92)" stroke="#c4894a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M7 3h10v4h-10l0 -4" />
        <path d="M12 7v4" />
        <path d="M12 11a2 2 0 0 1 2 2v6a2 2 0 1 1 -4 0v-6a2 2 0 0 1 2 -2" />
      </g>
    </svg>
  );
}

export function Logo({ tamanho = 24, className = "" }: { tamanho?: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <Marca tamanho={tamanho} />
      <span className="uppercase tracking-[0.2em] text-text-2" style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: tamanho * 0.8 }}>Navaja</span>
    </span>
  );
}

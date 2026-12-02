// Marca da Navaja: o mesmo símbolo + nome em todas as telas (nome em Big Shoulders, caixa alta, espaçado).
export function Marca({ tamanho = 24 }: { tamanho?: number }) {
  return (
    <svg aria-hidden width={tamanho} height={tamanho} viewBox="0 0 32 32" fill="none">
      <rect x="1" y="1" width="30" height="30" rx="8" fill="#111" stroke="#c4894a" strokeWidth="1.5" />
      {/* navalha aberta: cabo claro + lâmina caramelo com ponta em corte */}
      <rect x="4.2" y="20.6" width="13" height="5.2" rx="2.6" transform="rotate(-48 10.7 23.2)" fill="#f5f5f5" />
      <path d="M12.2 20.4 23.4 6.1 27 8.9 15.8 23.2Z" fill="#c4894a" />
      <path d="M23.4 6.1 27 8.9" stroke="#a4693a" strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="13.9" cy="21.8" r="1.25" fill="#111" />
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

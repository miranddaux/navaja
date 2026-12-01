import Link from "next/link";

// Abas de primeiro nível: texto + traço embaixo na aba atual (diferente das pílulas de filtro).
export function Tabs({ itens, rotulo }: { itens: { href: string; label: string; ativo: boolean }[]; rotulo: string }) {
  return (
    <nav aria-label={rotulo} className="flex gap-6 border-b border-line">
      {itens.map((i) => (
        <Link key={i.href} href={i.href} aria-current={i.ativo ? "page" : undefined}
          className={`-mb-px flex h-12 items-center border-b-2 text-card transition ${i.ativo ? "border-brand text-text" : "border-transparent text-text-3 hover:text-text"}`}>
          {i.label}
        </Link>
      ))}
    </nav>
  );
}

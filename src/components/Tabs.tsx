import Link from "next/link";

// Abas: pílulas; a ativa usa o estado selecionado do app (caramelo cheio).
export function Tabs({ itens, rotulo }: { itens: { href: string; label: string; ativo: boolean }[]; rotulo: string }) {
  return (
    <nav aria-label={rotulo} className="flex gap-2">
      {itens.map((i) => (
        <Link key={i.href} href={i.href} aria-current={i.ativo ? "page" : undefined}
          className={`flex h-10 items-center rounded-full border px-4 text-card transition ${i.ativo ? "selecionado" : "border-line bg-surface text-text-2 hover:text-text"}`}>
          {i.label}
        </Link>
      ))}
    </nav>
  );
}

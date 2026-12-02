import Link from "next/link";
import type { ReactNode } from "react";

// Pílula de filtro (Figma: tag-day): 32px, ativa em caramelo, inativa em surface.
export function Pill({ href, ativo, children }: { href: string; ativo: boolean; children: ReactNode }) {
  return (
    <Link href={href} aria-current={ativo ? "page" : undefined}
      className={`flex h-10 shrink-0 items-center rounded-full px-4 text-card transition border ${ativo ? "selecionado" : "border-transparent bg-surface text-text-2 hover:text-text"}`}>
      {children}
    </Link>
  );
}

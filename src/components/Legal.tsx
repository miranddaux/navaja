import type { ReactNode } from "react";
import { Logo } from "./Logo";
import { PageHeader } from "./PageHeader";

export function Legal({ titulo, children }: { titulo: string; children: ReactNode }) {
  return <main className="agenda-page max-w-md">
    <Logo />
    <PageHeader titulo={titulo} voltar="/" />
    <p className="agenda-card text-body-sm text-text-2">Versão inicial em linguagem simples. Será revisada por um advogado antes do lançamento oficial.</p>
    <div className="flex flex-col gap-6 text-body text-text-2 [&_h2]:text-h3 [&_h2]:text-text [&_li]:ml-4 [&_li]:list-disc [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-2 [&_section]:flex [&_section]:flex-col [&_section]:gap-2">{children}</div>
  </main>;
}

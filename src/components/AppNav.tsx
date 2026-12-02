"use client";

import { Suspense, use } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconAgenda, IconConfig, IconDono, IconEstilos } from "./Icons";

export type NavItem = { href: string; label: string; icone: "agenda" | "estilos" | "config" | "dono" };
const ICONES = { agenda: IconAgenda, estilos: IconEstilos, config: IconConfig, dono: IconDono };

// Mesma navegação em todo o app: barra inferior no celular, topo no computador.
export function AppNav({ itens, variante }: { itens: NavItem[]; variante: "topo" | "base" }) {
  const path = usePathname();
  const ativo = (h: string) => path === h || path.startsWith(h + "/");

  if (variante === "topo") {
    return (
      <nav aria-label="Principal" className="hidden items-center gap-2 md:flex">
        {itens.map((i) => {
          const Icone = ICONES[i.icone];
          return (
            <Link key={i.href} href={i.href} aria-current={ativo(i.href) ? "page" : undefined}
              className={`flex h-10 items-center gap-2 rounded-md px-4 text-body-sm font-medium transition ${ativo(i.href) ? "bg-surface-3 text-text" : "text-text-2 hover:text-text"}`}>
              <Icone /> {i.label}
            </Link>
          );
        })}
      </nav>
    );
  }
  return (
    <nav aria-label="Principal" className="fixed inset-x-4 bottom-[calc(16px+env(safe-area-inset-bottom))] z-20 mx-auto max-w-[359px] rounded-full border border-line bg-bg px-3 py-2 shadow-[0_8px_16px_rgba(0,0,0,0.64),0_2px_4px_rgba(0,0,0,0.4)] md:hidden print:hidden">
      <ul className="grid" style={{ gridTemplateColumns: `repeat(${itens.length}, minmax(0, 1fr))` }}>
        {itens.map((i) => {
          const Icone = ICONES[i.icone];
          return (
            <li key={i.href} className="flex justify-center">
              <Link href={i.href} aria-current={ativo(i.href) ? "page" : undefined}
                className={`flex min-h-[56px] w-full flex-col items-center justify-center gap-1 text-center text-label transition active:scale-95 ${ativo(i.href) ? "text-brand" : "text-text-2"}`}>
                <span className="flex size-6 items-center justify-center"><Icone /></span>
                <span className="leading-none">{i.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

const ITEM_DONO: NavItem = { href: "/dono", label: "Dono", icone: "dono" };

function ComDono({ itens, variante, promessa }: { itens: NavItem[]; variante: "topo" | "base"; promessa: Promise<boolean> }) {
  return <AppNav itens={use(promessa) ? [...itens, ITEM_DONO] : itens} variante={variante} />;
}

/** A tela não espera a checagem de "dono": o menu aparece já, e o item Dono entra quando a resposta chega. */
export function AppNavComDono(p: { itens: NavItem[]; variante: "topo" | "base"; promessa: Promise<boolean> }) {
  return <Suspense fallback={<AppNav itens={p.itens} variante={p.variante} />}><ComDono {...p} /></Suspense>;
}

import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { sessao } from "@/lib/supabase/server";
import { AppNavComDono, type NavItem } from "./AppNav";
import { Logo } from "./Logo";
import { AssinaturaVencida, AvisoAssinatura } from "./Assinatura";
import { acessoAte, diasRestantes, venceu } from "@/lib/assinatura";

// Moldura única das telas logadas: cabeçalho e navegação sempre no mesmo lugar ("Sair" fica no fim das Configurações).
export async function AppChrome({ children }: { children: ReactNode }) {
  const { db, userId } = await sessao();
  if (!userId) redirect("/login");
  // Não espera: a checagem de dono corre em paralelo com a página.
  const dono = Promise.resolve(db.rpc("eh_dono")).then((r) => !!r.data, () => false);
  // Assinatura: 30 dias grátis, depois Pix. Vencido = tela de pagamento (o dono da plataforma nunca é bloqueado).
  const { data: loja } = await db.from("barbershops").select("name,created_at,pago_ate").eq("owner_id", userId).maybeSingle();
  const ate = loja ? acessoAte(loja.created_at, loja.pago_ate) : null;
  const dias = ate ? diasRestantes(ate) : null;
  const vencido = ate !== null && venceu(ate) && !(await dono);

  // Três itens, como no Figma: Agenda é a base; Estilos reúne a prova virtual (catálogo, QR e resultados).
  const itens: NavItem[] = [
    { href: "/agenda", label: "Agenda", icone: "agenda" },
    { href: "/fim-de-ano", label: "Estilos", icone: "estilos" },
    { href: "/configuracao", label: "Configurações", icone: "config" },
  ];

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#conteudo" className="print:hidden sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-brand focus:px-4 focus:py-2 focus:text-bg">
        Pular para o conteúdo
      </a>
      <header className="sticky top-0 z-20 border-b border-line bg-bg/90 backdrop-blur print:hidden">
        <div className="flex h-16 w-full items-center justify-between gap-4 px-4 md:px-8">
          <Logo tamanho={26} />
          <AppNavComDono itens={itens} variante="topo" promessa={dono} />
        </div>
      </header>
      {loja && ate && dias !== null && !vencido && <AvisoAssinatura nome={loja.name} dias={dias} ate={ate} />}
      <div id="conteudo" className="flex-1 pb-[calc(112px+env(safe-area-inset-bottom))] md:pb-12 print:pb-0">{vencido && loja && ate ? <AssinaturaVencida nome={loja.name} ate={ate} /> : children}</div>
      <AppNavComDono itens={itens} variante="base" promessa={dono} />
    </div>
  );
}

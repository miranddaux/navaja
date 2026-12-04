import { Suspense } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ESTILOS, temFoto } from "@/lib/catalog";
import { brl } from "@/lib/precos";
import { CardEmBreve, CardEstilo } from "@/components/CardEstilo";
import { CardIa } from "@/components/CardIa";
import { PROVA_IA } from "@/lib/recursos";
import { Pill } from "@/components/Pill";
import { Tabs } from "@/components/Tabs";
import { Resultados } from "./resultados";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Estilos · Navaja" };

// A página lê cookies (login) e a URL (aba), então vai dentro de <Suspense>.
export default function FimDeAnoPage(props: PageProps<"/fim-de-ano">) {
  return (
    <Suspense fallback={<main className="flex-1" />}>
      <Catalogo searchParams={props.searchParams} />
    </Suspense>
  );
}

const ABAS = [
  { k: "fim-de-ano", label: "Fim de Ano", href: "/fim-de-ano" },
  { k: "cortes", label: "Cortes", href: "/fim-de-ano?aba=cortes" },
] as const;

async function Catalogo({ searchParams }: { searchParams: PageProps<"/fim-de-ano">["searchParams"] }) {
  const { aba, vista } = await searchParams;
  const resultados = vista === "resultados";
  const categoria = aba === "cortes" ? "cortes" : "fim-de-ano";
  const estilos = ESTILOS.filter((e) => e.categoria === categoria && temFoto(e.id));

  const supabase = await createClient();
  const { data: barbearia } = await supabase
    .from("barbershops")
    .select("id, name, slug, precos_estilos(style_id, preco)")
    .maybeSingle();
  if (!barbearia) redirect("/barbearia/nova");
  const precos: Record<string, number> = Object.fromEntries((barbearia.precos_estilos ?? []).map((p) => [p.style_id, Number(p.preco)]));
  // Catálogo único: o preço do serviço ligado ao estilo vale mais que a tabela antiga de preços.
  const { data: servicos } = await supabase.from("agenda_services").select("style_id, price").eq("shop_id", barbearia.id).eq("active", true).not("style_id", "is", null);
  for (const s of servicos ?? []) if (s.style_id && s.price !== null) precos[s.style_id] = Number(s.price);
  const total = estilos.length + (estilos.length % 2);
  const colunas = total % 4 === 0 ? "lg:grid-cols-4" : total % 3 === 0 ? "lg:grid-cols-3" : "lg:grid-cols-2";

  const abas = [
    { href: "/fim-de-ano", label: "Catálogo", ativo: !resultados },
    { href: "/fim-de-ano?vista=resultados", label: "Resultados", ativo: resultados },
  ];

  return (
    <main className="mx-auto flex w-full max-w-[1120px] flex-col gap-8 px-4 pt-8 md:px-8 md:pt-12">
      <header className="flex flex-col gap-2">
        <h1 className="text-h1">Estilos</h1>
        <p className="text-body text-text-2">{PROVA_IA ? `Prova virtual com IA de ${barbearia.name}.` : `Catálogo de estilos de ${barbearia.name}.`}</p>
      </header>

      <Tabs itens={abas} rotulo="Estilos" />

      {resultados ? (
        <Resultados nome={barbearia.name} slug={barbearia.slug} precos={precos} />
      ) : (
        <>
          <div className="flex flex-col gap-4 md:max-w-[448px]">
            {PROVA_IA && <CardIa href={`/b/${barbearia.slug}/nevou`} />}
            <Link href="/fim-de-ano/rosto" className="flex items-center justify-between gap-4 rounded-md border border-line bg-surface-1 p-4 transition hover:border-border-strong active:scale-[0.99]">
              <span className="flex flex-col gap-1">
                <span className="text-h4">Sugestão por rosto</span>
                <span className="text-body-sm text-text-2">Cliente na cadeira? Marque rosto, tipo de cabelo e comprimento e veja os cortes que combinam.</span>
              </span>
              <span aria-hidden className="text-text-3">→</span>
            </Link>
          </div>

          <section aria-labelledby="catalogo" className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <h2 id="catalogo" className="text-h2">Catálogo</h2>
              <p className="text-body text-text-2">Estilos disponíveis para a prova virtual.</p>
            </div>

            <nav aria-label="Categorias" className="flex gap-2">
              {ABAS.map((t) => (
                <Pill key={t.k} href={t.href} ativo={categoria === t.k}>{t.label}</Pill>
              ))}
            </nav>

            <ul className={`grid grid-cols-2 gap-2 md:gap-4 ${colunas}`}>
              {estilos.map((e) => (
                <CardEstilo key={e.id} id={e.id} tom={e.tom} nome={e.nome}>
                  {precos[e.id] != null ? (
                    <p className="text-h4 text-text">{brl(precos[e.id])}</p>
                  ) : (
                    <Link href="/precos" className="text-caption text-text-2 underline underline-offset-4 hover:text-text">Definir preço</Link>
                  )}
                </CardEstilo>
              ))}
              {estilos.length % 2 === 1 && <CardEmBreve />}
            </ul>
          </section>
        </>
      )}
    </main>
  );
}

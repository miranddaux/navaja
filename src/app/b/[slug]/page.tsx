import { BookingForm } from "@/components/agenda/BookingForm";
import { MinhaReserva } from "@/components/agenda/MinhaReserva";
import { ButtonLink } from "@/components/Button";
import { catalog, logoPublico } from "@/lib/agenda-server";
import { dayInShop } from "@/lib/agenda";
import { waLink } from "@/lib/whatsapp";
import { PROVA_IA } from "@/lib/recursos";
import { AgendaIndisponivel } from "@/components/AgendaIndisponivel";
import { barbeariaAtiva } from "@/lib/agenda-server";

export default async function PublicShop({ params, searchParams }: PageProps<"/b/[slug]">) {
  const { slug } = await params;
  const { estilo } = await searchParams;
  const [shop, logo, ativa] = await Promise.all([catalog(slug), logoPublico(slug).catch(() => null), barbeariaAtiva(slug)]);
  if (!ativa) return <AgendaIndisponivel nome={shop.shop_name} whatsapp={shop.whatsapp} />;
  // Vindo da prova virtual (?estilo=nevou): já seleciona o serviço que o barbeiro ligou a esse estilo.
  const inicial = typeof estilo === "string" ? shop.services.find((s) => s.style_id === estilo)?.id : undefined;
  return <main className="agenda-page max-w-md">
    <header className="flex flex-col items-center gap-2 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {logo && <img src={logo} alt="" className="size-20 rounded-full border border-line object-cover" />}
      <p className="text-card text-text-2">{shop.shop_name}</p>
      <h1 className="text-h1">Agendar horário</h1>
      <p className="text-body text-text-2">Escolha o serviço, o dia e o horário.</p>
    </header>
    <MinhaReserva slug={slug} />
    <a className="flex flex-col gap-1 rounded-md border border-line bg-surface-1 p-4 transition hover:border-border-strong" href={`/b/${slug}/nevou`}>
      <span className="text-h4 text-text">Em dúvida no corte?</span>
      <span className="text-body-sm text-text-2">{PROVA_IA ? "Veja como fica em você antes de agendar →" : "Veja os estilos do Réveillon antes de agendar →"}</span>
    </a>
    <BookingForm slug={slug} services={shop.services} initialDay={dayInShop()} initialService={inicial} />
    {shop.whatsapp && <div className="flex justify-center"><ButtonLink href={waLink(shop.whatsapp)} variant="ghost" rel="noreferrer" target="_blank">Falar com a barbearia</ButtonLink></div>}
  </main>;
}

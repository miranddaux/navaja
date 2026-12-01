import { BookingForm } from "@/components/agenda/BookingForm";
import { ButtonLink } from "@/components/Button";
import { catalog } from "@/lib/agenda-server";
import { dayInShop } from "@/lib/agenda";
import { waLink } from "@/lib/whatsapp";

export default async function PublicShop({ params }: PageProps<"/b/[slug]">) {
  const { slug } = await params;
  const shop = await catalog(slug);
  return <main className="agenda-page max-w-md">
    <header className="flex flex-col items-center gap-2 text-center">
      <p className="text-card text-text-2">{shop.shop_name}</p>
      <h1 className="text-h1">Agendar horário</h1>
      <p className="text-body text-text-2">Escolha o serviço, o dia e o horário.</p>
    </header>
    <a className="flex flex-col gap-1 rounded-md border border-line bg-surface-1 p-4 transition hover:border-border-strong" href={`/b/${slug}/nevou`}>
      <span className="text-h4 text-text">Em dúvida no corte ou na cor?</span>
      <span className="text-body-sm text-text-2">Veja o estilo no seu rosto antes de agendar →</span>
    </a>
    <BookingForm slug={slug} services={shop.services} initialDay={dayInShop()} />
    {shop.whatsapp && <div className="flex justify-center"><ButtonLink href={waLink(shop.whatsapp)} variant="ghost" rel="noreferrer" target="_blank">Falar com a barbearia</ButtonLink></div>}
  </main>;
}

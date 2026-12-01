import { BookingForm } from "@/components/agenda/BookingForm";
import { catalog } from "@/lib/agenda-server";
import { dayInShop } from "@/lib/agenda";
import { waLink } from "@/lib/whatsapp";

export default async function PublicShop({ params }: PageProps<"/b/[slug]">) {
  const { slug } = await params;
  const shop = await catalog(slug);
  return <main className="agenda-page max-w-md">
    <header><p className="text-card text-brand">{shop.shop_name}</p><h1 className="text-h1">Agendar horário</h1></header>
    <BookingForm slug={slug} services={shop.services} initialDay={dayInShop()} />
    {shop.whatsapp && <a className="text-brand underline" href={waLink(shop.whatsapp)} rel="noreferrer">Falar com a barbearia</a>}
  </main>;
}

import { BookingForm } from "@/components/agenda/BookingForm";
import { PageHeader } from "@/components/PageHeader";
import { catalog, ownShop } from "@/lib/agenda-server";
import { dayInShop, offsetDay, validDay } from "@/lib/agenda";

export default async function Manual({ searchParams }: PageProps<"/agenda/nova">) {
  const { shop } = await ownShop();
  const { services } = await catalog(shop.slug);
  const { dia } = await searchParams;
  const today = dayInShop();
  const initialDay = validDay(dia) && dia >= today && dia <= offsetDay(today, 60) ? dia : today;
  return <main className="agenda-page max-w-md">
    <PageHeader titulo="Novo agendamento" voltar="/agenda" />
    <BookingForm slug={shop.slug} services={services} initialDay={initialDay} manual />
  </main>;
}

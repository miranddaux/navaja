import { OwnerBookingForm } from "@/components/agenda/OwnerBookingForm";
import { PageHeader } from "@/components/PageHeader";
import { ownShop } from "@/lib/agenda-server";
import { dayInShop, validDay } from "@/lib/agenda";

export default async function Nova({ searchParams }: PageProps<"/agenda/nova">) {
  const { db, shop } = await ownShop();
  const { dia, hora, servico } = await searchParams;
  const { data, error } = await db.from("agenda_services").select("id,name,minutes,price").eq("shop_id", shop.id).eq("active", true).order("name");
  if (error) throw new Error("Falha ao consultar serviços");
  const day = validDay(dia) ? dia : dayInShop();
  const time = typeof hora === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(hora) ? hora : "09:00";
  const services = data.map(s => ({ ...s, price: s.price === null ? null : Number(s.price) }));
  return <main className="agenda-page max-w-md">
    <PageHeader titulo="Novo agendamento" voltar={`/agenda?dia=${day}`} />
    <OwnerBookingForm services={services} dia={day} hora={time} voltar={`/agenda?dia=${day}`}
      servicoInicial={typeof servico === "string" && services.some(s => s.id === servico) ? servico : undefined} />
  </main>;
}

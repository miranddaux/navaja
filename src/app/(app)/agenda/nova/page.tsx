import { OwnerBookingForm } from "@/components/agenda/OwnerBookingForm";
import { PageHeader } from "@/components/PageHeader";
import { ownShop } from "@/lib/agenda-server";
import { dayInShop, validDay } from "@/lib/agenda";
import { mascaraTelefone } from "@/lib/validate";

export default async function Nova({ searchParams }: PageProps<"/agenda/nova">) {
  const { db, shop } = await ownShop();
  const { dia, hora, servico, nome, de } = await searchParams;
  const { data, error } = await db.from("agenda_services").select("id,name,minutes,price").eq("shop_id", shop.id).eq("active", true).order("name");
  if (error) throw new Error("Falha ao consultar serviços");
  const day = validDay(dia) ? dia : dayInShop();
  const time = typeof hora === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(hora) ? hora : "09:00";
  // "Agendar novamente": traz nome, WhatsApp e o serviço da reserva anterior.
  const anterior = typeof de === "string" && /^[0-9a-f-]{36}$/.test(de)
    ? (await db.from("agenda_bookings").select("customer_name,phone,service_id").eq("id", de).eq("shop_id", shop.id).maybeSingle()).data : null;
  const services = data.map(s => ({ ...s, price: s.price === null ? null : Number(s.price) }));
  return <main className="agenda-page max-w-md">
    <PageHeader titulo="Novo agendamento" voltar={`/agenda?dia=${day}`} />
    <OwnerBookingForm services={services} dia={day} hora={time} voltar={`/agenda?dia=${day}`}
      servicoInicial={[typeof servico === "string" ? servico : undefined, anterior?.service_id].find(id => id && services.some(s => s.id === id))}
      nomeInicial={anterior?.customer_name ?? (typeof nome === "string" ? nome.slice(0, 80) : undefined)}
      foneInicial={anterior?.phone ? mascaraTelefone(anterior.phone.slice(2)) : undefined} />
  </main>;
}

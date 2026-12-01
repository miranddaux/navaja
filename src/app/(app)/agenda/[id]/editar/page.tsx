import { notFound } from "next/navigation";
import { OwnerBookingForm } from "@/components/agenda/OwnerBookingForm";
import { PageHeader } from "@/components/PageHeader";
import { ownShop } from "@/lib/agenda-server";
import { clock } from "@/lib/agenda";

export default async function Editar({ params }: PageProps<"/agenda/[id]/editar">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { db, shop } = await ownShop();
  const [b, s] = await Promise.all([
    db.from("agenda_bookings").select("id,starts_at,service_id,customer_name,notes,cancelled_at").eq("id", id).maybeSingle(),
    db.from("agenda_services").select("id,name,minutes,price,active").eq("shop_id", shop.id).order("name"),
  ]);
  const bk = b.data;
  if (!bk || bk.cancelled_at || s.error) notFound();
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date(bk.starts_at));
  // Serviços ativos + o serviço atual da reserva (mesmo que tenha sido desativado depois).
  const services = s.data.filter(x => x.active || x.id === bk.service_id).map(x => ({ id: x.id, name: x.name, minutes: x.minutes, price: x.price === null ? null : Number(x.price) }));
  return <main className="agenda-page max-w-md">
    <PageHeader titulo="Remarcar ou editar" voltar={`/agenda/${id}`} />
    <OwnerBookingForm services={services} dia={day} hora={clock(bk.starts_at)} servicoInicial={bk.service_id} voltar={`/agenda/${id}`}
      edicao={{ id, nome: bk.customer_name, notas: bk.notes ?? "" }} />
  </main>;
}

import { PageHeader } from "@/components/PageHeader";
import { ownShop } from "@/lib/agenda-server";
import { weekdays } from "@/lib/agenda";
import { HoursForm, ServiceForm } from "./forms";

export default async function Setup() {
  const { db, shop } = await ownShop();
  const [services, hours] = await Promise.all([
    db.from("agenda_services").select("id,name,minutes,active").eq("shop_id", shop.id).order("name").order("id"),
    db.from("agenda_hours").select("weekday,opens,closes").eq("shop_id", shop.id).order("weekday"),
  ]);
  if (services.error || hours.error) throw new Error("Falha ao consultar configuração");
  return <main className="agenda-page max-w-md">
    <PageHeader titulo="Serviços e expediente" />
    <section className="flex flex-col gap-4"><h2 className="text-h3">Serviços</h2>
      {services.data.map(s => <details key={s.id}><summary className="cursor-pointer py-2">{s.name} · {s.minutes} min {s.active ? "" : "· inativo"}</summary><ServiceForm service={s} /></details>)}
      <details open={!services.data.length}><summary className="cursor-pointer py-2 text-brand">Novo serviço</summary><ServiceForm /></details>
    </section>
    <section className="flex flex-col gap-4"><h2 className="text-h3">Expediente semanal</h2>
      <p className="text-body-sm text-text-2">Horário de Brasília. Alterações valem para novas reservas.</p>
      {weekdays.map((day, i) => {
        const h = hours.data.find(row => row.weekday === i);
        return <details key={day}><summary className="cursor-pointer py-2">{day} · {h ? h.opens.slice(0,5) + " – " + h.closes.slice(0,5) : "fechado"}</summary>
          <HoursForm weekday={i} hours={h} /></details>;
      })}
    </section>
  </main>;
}

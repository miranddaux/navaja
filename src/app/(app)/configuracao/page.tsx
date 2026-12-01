import Link from "next/link";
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
  const linha = "flex min-h-12 items-center gap-2 rounded-md border border-line bg-surface-1 px-4 text-body";
  return <main className="agenda-page max-w-md">
    <header className="flex flex-col gap-2">
      <PageHeader titulo="Configurações" />
      <p className="text-body text-text-2">Serviços, expediente e preços de {shop.name}.</p>
    </header>

    <section className="flex flex-col gap-4" aria-labelledby="servicos">
      <h2 id="servicos" className="text-h2">Serviços</h2>
      <p className="text-body text-text-2">O que o cliente pode agendar e quanto tempo cada um leva.</p>
      <div className="flex flex-col gap-2">
        {services.data.map(s => <details key={s.id} className="group"><summary className={linha}><span className="font-semibold">{s.name}</span><span className="text-text-2">· {s.minutes} min{s.active ? "" : " · inativo"}</span></summary><div className="pt-2"><ServiceForm service={s} /></div></details>)}
        <details open={!services.data.length}><summary className={linha + " text-text"}><span className="font-semibold">+ Novo serviço</span></summary><div className="pt-2"><ServiceForm /></div></details>
      </div>
    </section>

    <section className="flex flex-col gap-4" aria-labelledby="expediente">
      <h2 id="expediente" className="text-h2">Expediente semanal</h2>
      <p className="text-body text-text-2">Horário de Brasília. Alterações valem para novas reservas.</p>
      <div className="flex flex-col gap-2">
        {weekdays.map((day, i) => {
          const h = hours.data.find(row => row.weekday === i);
          return <details key={day}><summary className={linha}><span className="font-semibold">{day}</span><span className={h ? "text-text-2" : "text-text-3"}>· {h ? h.opens.slice(0,5) + " – " + h.closes.slice(0,5) : "fechado"}</span></summary>
            <div className="pt-2"><HoursForm weekday={i} hours={h} /></div></details>;
        })}
      </div>
    </section>

    <section className="flex flex-col gap-4" aria-labelledby="precos">
      <h2 id="precos" className="text-h2">Prova virtual</h2>
      <Link href="/precos" className={linha + " justify-between hover:border-border-strong"}><span className="font-semibold">Preços dos estilos</span><span aria-hidden className="text-text-3">→</span></Link>
    </section>
  </main>;
}

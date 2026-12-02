import { PageHeader } from "@/components/PageHeader";
import { CopyButton } from "@/components/CopyButton";
import { ButtonLink } from "@/components/Button";
import { ownShop } from "@/lib/agenda-server";
import { weekdays } from "@/lib/agenda";
import { DefaultWeek, HoursRow, Servicos } from "./forms";

export default async function Setup() {
  const { db, shop } = await ownShop();
  const [services, hours] = await Promise.all([
    db.from("agenda_services").select("id,name,minutes,price,active,style_id").eq("shop_id", shop.id).order("name").order("id"),
    db.from("agenda_hours").select("weekday,opens,closes").eq("shop_id", shop.id).order("weekday"),
  ]);
  if (services.error || hours.error) throw new Error("Falha ao consultar configuração");
  const pronto = services.data.some(s => s.active) && hours.data.length > 0;
  const falta = [!services.data.some(s => s.active) && "um serviço", !hours.data.length && "o expediente"].filter(Boolean).join(" e ");
  return <main className="agenda-page max-w-md">
    <header className="flex flex-col gap-2">
      <PageHeader titulo="Configurações" />
      <p className="text-body text-text-2">Tudo salva sozinho. É só mexer.</p>
      {pronto
        ? <div className="agenda-ok flex flex-col gap-4">
          <p role="status">Pronto: seus clientes já conseguem agendar em /b/{shop.slug}.</p>
          <div className="flex flex-wrap items-center gap-2">
            <CopyButton texto={"/b/" + shop.slug} rotulo="Copiar link público" />
            <ButtonLink href={"/b/" + shop.slug} variant="ghost">Ver página do cliente</ButtonLink>
          </div>
        </div>
        : <p role="status" className="agenda-card text-body-sm text-text-2">Falta {falta} para o cliente poder agendar.</p>}
    </header>

    <section className="flex flex-col gap-4" aria-labelledby="servicos">
      <h2 id="servicos" className="text-h2">Serviços</h2>
      <Servicos inicial={services.data.map(s => ({ key: s.id, id: s.id, name: s.name, minutes: s.minutes, price: s.price === null ? null : Number(s.price), active: s.active, style_id: s.style_id }))} />
    </section>

    <section className="flex flex-col gap-4" aria-labelledby="expediente">
      <h2 id="expediente" className="text-h2">Expediente</h2>
      <DefaultWeek configured={hours.data.length > 0} />
      <ul className="flex flex-col gap-2">
        {weekdays.map((_, i) => { const h = hours.data.find(x => x.weekday === i); return <HoursRow key={`${i}-${h?.opens}-${h?.closes}`} weekday={i} hours={h} />; })}
      </ul>
      <p className="text-caption text-text-3">Horário de Brasília. Mudanças valem para novas reservas.</p>
    </section>
  </main>;
}

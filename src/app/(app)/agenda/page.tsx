import Link from "next/link";
import { Button, ButtonLink } from "@/components/Button";
import { CopyButton } from "@/components/CopyButton";
import { PageHeader } from "@/components/PageHeader";
import { ownShop } from "@/lib/agenda-server";
import { clock, dayInShop, offsetDay, validDay, zone } from "@/lib/agenda";
import { waLink } from "@/lib/whatsapp";
import { Cancel } from "./cancel";

export default async function Agenda({ searchParams }: PageProps<"/agenda">) {
  const { shop, db } = await ownShop();
  const { dia } = await searchParams;
  const day = validDay(dia) ? dia : dayInShop();
  const { data, error } = await db.from("agenda_bookings")
    .select("id,starts_at,ends_at,service_name,customer_name,phone,cancelled_at").eq("shop_id", shop.id)
    .gte("starts_at", day + " 00:00 " + zone).lt("starts_at", offsetDay(day, 1) + " 00:00 " + zone).order("starts_at");
  const requestedAt = new Date().getTime();
  if (error) throw new Error("Falha ao consultar agenda");
  const path = "/b/" + shop.slug;
  return <main className="agenda-page max-w-2xl">
    <header><p className="text-card text-brand">{shop.name}</p><PageHeader titulo="Agenda diária" /></header>
    <div className="flex flex-wrap gap-2"><ButtonLink href={"/agenda/nova?dia=" + day}>Novo agendamento</ButtonLink>
      <ButtonLink href={path} variant="secondary">Ver página do cliente</ButtonLink>
      <CopyButton texto={path} rotulo="Copiar link público" /></div>
    <form className="flex flex-wrap items-end gap-2">
      <label className="agenda-label">Dia da agenda<input key={day} className="agenda-input" type="date" name="dia" defaultValue={day} required /></label>
      <Button size="md" variant="secondary">Ver dia</Button>
      <Link className="p-2 text-brand underline" href="/agenda">Hoje</Link>
    </form>
    <section className="flex flex-col gap-4" aria-label="Agendamentos">
      {!data.length && <div className="agenda-card"><p>Nenhum agendamento neste dia.</p>
        <Link className="text-brand underline" href="/configuracao">Configurar serviços e expediente</Link></div>}
      {data.map(b => <article key={b.id} className="agenda-card">
        <p className="text-card text-brand">{clock(b.starts_at)} – {clock(b.ends_at)} · {b.cancelled_at ? "Cancelado" : "Confirmado"}</p>
        <h2 className="text-h3">{b.customer_name}</h2><p>{b.service_name}</p>
        {!b.cancelled_at && <a className="w-fit text-brand underline" rel="noreferrer" href={waLink(b.phone, "Olá! Aqui é da " + shop.name + ", sobre seu horário de " + clock(b.starts_at) + ".")}>Chamar no WhatsApp</a>}
        {!b.cancelled_at && Date.parse(b.starts_at) > requestedAt && <Cancel id={b.id} />}
      </article>)}
    </section>
  </main>;
}

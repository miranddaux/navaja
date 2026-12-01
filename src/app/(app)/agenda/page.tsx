import { ButtonLink } from "@/components/Button";
import { CopyButton } from "@/components/CopyButton";
import { ownShop } from "@/lib/agenda-server";
import { clock, dayInShop, dayLabel, offsetDay, validDay, zone } from "@/lib/agenda";
import { waLink } from "@/lib/whatsapp";
import { Cancel } from "./cancel";
import { DayNav } from "./day-nav";

export default async function Agenda({ searchParams }: PageProps<"/agenda">) {
  const { shop, db } = await ownShop();
  const { dia } = await searchParams;
  const hojeStr = dayInShop();
  const day = validDay(dia) ? dia : hojeStr;
  const { data, error } = await db.from("agenda_bookings")
    .select("id,starts_at,ends_at,service_name,customer_name,phone,cancelled_at").eq("shop_id", shop.id)
    .gte("starts_at", day + " 00:00 " + zone).lt("starts_at", offsetDay(day, 1) + " 00:00 " + zone).order("starts_at");
  const requestedAt = new Date().getTime();
  if (error) throw new Error("Falha ao consultar agenda");
  const path = "/b/" + shop.slug;
  const ativos = data.filter(b => !b.cancelled_at).length;
  return <main className="agenda-page max-w-2xl">
    <header className="flex flex-col gap-2">
      <h1 className="text-h1">Agenda</h1>
      <p className="text-body text-text-2">{dayLabel(day)}{day === hojeStr ? " · hoje" : ""} · {ativos} {ativos === 1 ? "agendamento" : "agendamentos"}</p>
    </header>

    <DayNav day={day} prev={offsetDay(day, -1)} next={offsetDay(day, 1)} hoje={day === hojeStr} />

    <div className="flex flex-wrap items-center gap-2">
      <ButtonLink href={"/agenda/nova?dia=" + day} className="w-full sm:w-auto">Novo agendamento</ButtonLink>
      <CopyButton texto={path} rotulo="Copiar link público" />
      <ButtonLink href={path} variant="ghost">Ver página do cliente</ButtonLink>
    </div>

    <section className="flex flex-col gap-4" aria-label="Agendamentos">
      {!data.length && <div className="agenda-card items-center py-8 text-center">
        <p className="text-h4">Nenhum agendamento neste dia</p>
        <p className="text-body text-text-2">Compartilhe o link público ou crie um agendamento manual.</p>
        <ButtonLink href="/configuracao" variant="ghost">Configurar serviços e expediente</ButtonLink>
      </div>}
      {data.map(b => <article key={b.id} className={"agenda-card" + (b.cancelled_at ? " opacity-70" : "")}>
        <div className="flex items-center justify-between gap-4">
          <p className="text-h4">{clock(b.starts_at)} – {clock(b.ends_at)}</p>
          {b.cancelled_at
            ? <span className="rounded-full border border-line bg-surface-3 px-3 py-1 text-label text-text-2">Cancelado</span>
            : <span className="rounded-full border border-ok-line bg-ok-bg px-3 py-1 text-label text-ok">Confirmado</span>}
        </div>
        <div className="flex flex-col gap-1">
          <h2 className="text-h3">{b.customer_name}</h2>
          <p className="text-body text-text-2">{b.service_name}</p>
        </div>
        {!b.cancelled_at && <div className="flex flex-wrap items-center gap-2">
          <ButtonLink href={waLink(b.phone, "Olá! Aqui é da " + shop.name + ", sobre seu horário de " + clock(b.starts_at) + ".")} rel="noreferrer" target="_blank" variant="secondary">Chamar no WhatsApp</ButtonLink>
          {Date.parse(b.starts_at) > requestedAt && <Cancel id={b.id} />}
        </div>}
      </article>)}
    </section>
  </main>;
}

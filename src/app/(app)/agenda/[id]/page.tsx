import { notFound } from "next/navigation";
import { ButtonLink } from "@/components/Button";
import { PageHeader } from "@/components/PageHeader";
import { IconAgenda, IconClock, IconEstilos, IconPrecos } from "@/components/Icons";
import { Avatar, StatusChip } from "@/components/agenda/ui";
import { ownShop } from "@/lib/agenda-server";
import { sessao } from "@/lib/supabase/server";
import { brlFull, clock, shortDate, statusOf, type Booking } from "@/lib/agenda";
import { waLink } from "@/lib/whatsapp";
import { Acoes } from "./acoes";
import { Observacoes } from "./observacoes";

const COLUNAS = "id,starts_at,ends_at,service_id,service_name,customer_name,phone,cancelled_at,completed_at,no_show_at,notes,price";
const dia = (i: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date(i));

function Linha({ icone, rotulo, valor }: { icone: React.ReactNode; rotulo: string; valor: string }) {
  return <div className="flex min-h-[52px] items-center justify-between gap-4 border-b border-line px-4 last:border-b-0">
    <span className="flex items-center gap-2 text-body text-text-2"><span className="text-text-3">{icone}</span>{rotulo}</span>
    <span className="text-right text-h4">{valor}</span>
  </div>;
}

export default async function Detalhe({ params, searchParams }: PageProps<"/agenda/[id]">) {
  const { id } = await params;
  const { alterado } = await searchParams;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { db } = await sessao();
  const [{ shop }, { data: b }] = await Promise.all([ownShop(), db.from("agenda_bookings").select(COLUNAS).eq("id", id).maybeSingle<Booking>()]);
  if (!b) notFound();
  // Histórico do cliente pelo WhatsApp (sem cadastro de cliente ainda).
  let visitas = 0, desde = "";
  if (b.phone) {
    const { data } = await db.from("agenda_bookings").select("starts_at").eq("shop_id", shop.id).eq("phone", b.phone)
      .is("cancelled_at", null).lte("starts_at", new Date().toISOString()).order("starts_at");
    visitas = data?.length ?? 0;
    if (data?.[0]) desde = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", month: "short", year: "numeric" }).format(new Date(data[0].starts_at)).replace(".", "");
  }
  const minutos = Math.round((Date.parse(b.ends_at) - Date.parse(b.starts_at)) / 60000);
  const started = Date.parse(b.starts_at) <= new Date().getTime();
  const status = statusOf(b);
  const d = dia(b.starts_at);
  return <main className="agenda-page max-w-md">
    <PageHeader titulo="Agendamento" voltar={`/agenda?dia=${d}`} />

    {/* O cliente tem que ficar sabendo de qualquer mudança: 1 toque abre o WhatsApp dele com a mensagem pronta. */}
    {b.phone && status === "cancelled" && <section className="agenda-card" aria-label="Avisar o cliente">
      <p className="text-h4">Horário cancelado e liberado</p>
      <p className="text-body-sm text-text-2">Avise {b.customer_name.split(" ")[0]} para ele não ir à toa.</p>
      <ButtonLink href={waLink(b.phone, `Olá, ${b.customer_name.split(" ")[0]}! Aqui é da ${shop.name}. Precisei cancelar seu horário de ${b.service_name} de ${shortDate(d)} às ${clock(b.starts_at)}. Posso te encaixar em outro horário?`)} target="_blank" rel="noreferrer" className="w-full">Avisar no WhatsApp</ButtonLink>
    </section>}
    {b.phone && status !== "cancelled" && alterado === "1" && <section className="agenda-ok flex flex-col gap-4" aria-label="Avisar o cliente">
      <p role="status" className="text-h4">Horário atualizado</p>
      <ButtonLink href={waLink(b.phone, `Olá, ${b.customer_name.split(" ")[0]}! Aqui é da ${shop.name}. Seu horário de ${b.service_name} ficou para ${shortDate(d)} às ${clock(b.starts_at)}. Está confirmado?`)} target="_blank" rel="noreferrer" className="w-full">Avisar o cliente da mudança</ButtonLink>
    </section>}

    <section className="flex items-center justify-between gap-2 rounded-lg border border-line bg-surface px-4 py-6" aria-label="Cliente">
      <div className="flex min-w-0 items-center gap-2">
        <Avatar name={b.customer_name} size={52} />
        <div className="flex min-w-0 flex-col">
          <h2 className="truncate text-h3 font-medium">{b.customer_name}</h2>
          <p className="text-body-sm text-text-2">{!b.phone ? "Sem WhatsApp" : visitas > 1 ? `Cliente desde ${desde} · ${visitas} visitas` : "Primeira visita"}</p>
        </div>
      </div>
      <StatusChip booking={b} />
    </section>

    <section className="flex flex-col gap-4">
      <div className="overflow-hidden rounded-md border border-line bg-surface" role="group" aria-label="Detalhes">
        <Linha icone={<IconAgenda />} rotulo="Data" valor={shortDate(d)} />
        <Linha icone={<IconClock />} rotulo="Horário" valor={`${clock(b.starts_at)} — ${clock(b.ends_at)} (${minutos} min)`} />
        <Linha icone={<IconEstilos />} rotulo="Serviço" valor={b.service_name} />
        <Linha icone={<IconPrecos />} rotulo="Valor" valor={brlFull(b.price)} />
      </div>
      <Observacoes id={b.id} startsAt={b.starts_at} serviceId={b.service_id} name={b.customer_name} inicial={b.notes ?? ""} />
      {status !== "cancelled" && <div className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-2">
          <ButtonLink href={`/agenda/${b.id}/editar`} variant="secondary" className="w-full">Remarcar ou editar</ButtonLink>
          <ButtonLink href={`/agenda/${b.id}/cliente`} variant="secondary" className="w-full">Perfil do cliente</ButtonLink>
        </div>
        {b.phone && <ButtonLink href={waLink(b.phone, `Olá! Aqui é da ${shop.name}, sobre seu horário de ${shortDate(d)} às ${clock(b.starts_at)}.`)} target="_blank" rel="noreferrer" variant="ghost" className="self-center">Chamar no WhatsApp</ButtonLink>}
      </div>}
    </section>

    <Acoes id={b.id} status={status} started={started} startLabel={clock(b.starts_at)} past={started} />
  </main>;
}

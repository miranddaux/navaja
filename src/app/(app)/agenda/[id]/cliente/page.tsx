import { notFound } from "next/navigation";
import { ButtonLink } from "@/components/Button";
import { PageHeader } from "@/components/PageHeader";
import { Avatar } from "@/components/agenda/ui";
import { ownShop } from "@/lib/agenda-server";
import { brlFull, statusOf, type Booking } from "@/lib/agenda";

const COLUNAS = "id,starts_at,ends_at,service_id,service_name,customer_name,phone,cancelled_at,completed_at,no_show_at,notes,price";
const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", ...o });

function Stat({ valor, rotulo }: { valor: string; rotulo: string }) {
  return <div className="flex flex-1 flex-col items-center gap-1 rounded-md border border-line bg-surface px-2 py-3 text-center">
    <span className="text-h4">{valor}</span><span className="text-caption text-text-2">{rotulo}</span>
  </div>;
}

// Tela 04 do Figma: perfil do cliente montado só com as reservas (cliente = mesmo WhatsApp). Sem foto.
export default async function Cliente({ params }: PageProps<"/agenda/[id]/cliente">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { db, shop } = await ownShop();
  const { data: base } = await db.from("agenda_bookings").select(COLUNAS).eq("id", id).maybeSingle<Booking>();
  if (!base) notFound();
  const { data } = base.phone
    ? await db.from("agenda_bookings").select(COLUNAS).eq("shop_id", shop.id).eq("phone", base.phone).order("starts_at", { ascending: false }).returns<Booking[]>()
    : { data: [base] };
  const todas = data ?? [base];
  const agora = new Date().getTime();
  // Visita = horário que já passou e o cliente não faltou nem cancelou.
  const visitas = todas.filter(b => { const s = statusOf(b); return s !== "cancelled" && s !== "no_show" && Date.parse(b.starts_at) <= agora; });
  const faltas = todas.filter(b => statusOf(b) === "no_show").length;
  const total = visitas.reduce((t, b) => t + Number(b.price ?? 0), 0);
  const datas = visitas.map(b => Date.parse(b.starts_at)).sort((a, b) => a - b);
  const dias = datas.length > 1 ? (datas[datas.length - 1] - datas[0]) / 86400000 / (datas.length - 1) : null;
  const frequencia = dias === null ? "—" : dias < 10 ? `${Math.max(1, Math.round(dias))} d` : `${Math.round(dias / 7)} sem`;
  const contagem = new Map<string, number>();
  for (const b of visitas) contagem.set(b.service_name, (contagem.get(b.service_name) ?? 0) + 1);
  const favorito = [...contagem.entries()].sort((a, b) => b[1] - a[1])[0];
  const desde = datas[0] ? fmt({ month: "short", year: "numeric" }).format(datas[0]).replace(".", "") : null;
  const sub = [visitas.length > 1 && desde ? `Cliente desde ${desde}` : visitas.length === 1 ? "Primeira visita" : "Ainda sem visitas", faltas ? `${faltas} ${faltas === 1 ? "falta" : "faltas"}` : ""].filter(Boolean).join(" · ");

  return <main className="agenda-page max-w-md">
    <PageHeader titulo="Perfil do cliente" voltar={`/agenda/${id}`} />
    <section className="flex flex-col items-center gap-2 rounded-lg border border-line bg-surface px-4 py-6 text-center" aria-label="Cliente">
      <Avatar name={base.customer_name} size={52} />
      <h2 className="text-h3 font-medium">{base.customer_name}</h2>
      <p className="text-body-sm text-text-2">{sub}</p>
    </section>
    <section aria-label="Resumo" className="flex gap-2">
      <Stat valor={String(visitas.length)} rotulo="Visitas" />
      <Stat valor={brlFull(total)} rotulo="Total gasto" />
      <Stat valor={frequencia} rotulo="Frequência" />
    </section>
    {favorito && <section className="flex flex-col gap-2">
      <h3 className="text-label text-text-2">Corte favorito</h3>
      <p className="flex flex-col gap-1 rounded-md border border-line bg-surface px-4 py-3">
        <span className="text-h4">{favorito[0]}</span>
        <span className="text-body-sm text-text-2">{favorito[1]} {favorito[1] === 1 ? "vez" : "vezes"}</span>
      </p>
    </section>}
    <section className="flex flex-col gap-2">
      <h3 className="text-label text-text-2">Histórico</h3>
      {visitas.length ? <ul className="flex flex-col gap-2">
        {visitas.slice(0, 5).map(b => <li key={b.id} className="flex items-center justify-between gap-4 rounded-md border border-line bg-surface px-4 py-3">
          <span className="flex flex-col"><span className="text-h4">{fmt({ day: "2-digit", month: "long" }).format(new Date(b.starts_at))}</span><span className="text-body-sm text-text-2">{b.service_name}</span></span>
          <span className="text-h4">{brlFull(b.price)}</span>
        </li>)}
      </ul> : <p className="text-body-sm text-text-2">O histórico aparece depois da primeira visita.</p>}
    </section>
    <ButtonLink href={`/agenda/nova?de=${id}`} className="w-full">Agendar novamente</ButtonLink>
  </main>;
}

import { PageHeader } from "@/components/PageHeader";
import { CopyButton } from "@/components/CopyButton";
import { IconCheck } from "@/components/Icons";
import { Button, ButtonLink } from "@/components/Button";
import { ownShop } from "@/lib/agenda-server";
import { sessao } from "@/lib/supabase/server";
import { weekdays } from "@/lib/agenda";
import { acessoAte, dataCurta, diasRestantes, PRECO_FUNDADOR, PIX_CHAVE, PIX_MOSTRA } from "@/lib/assinatura";
import { DefaultWeek, FotoConfig, HoursRow, Servicos } from "./forms";

export default async function Setup() {
  // Tudo em paralelo (1 ida ao banco): o RLS já limita as linhas à barbearia de quem está logado.
  const { db, email } = await sessao();
  const [{ shop }, services, hours] = await Promise.all([
    ownShop(),
    db.from("agenda_services").select("id,name,minutes,price,active,style_id").order("name").order("id"),
    db.from("agenda_hours").select("weekday,opens,closes").order("weekday"),
  ]);
  if (services.error || hours.error) throw new Error("Falha ao consultar configuração");
  const pronto = services.data.some(s => s.active) && hours.data.length > 0;
  const falta = [!services.data.some(s => s.active) && "um serviço", !hours.data.length && "o expediente"].filter(Boolean).join(" e ");
  return <main className="agenda-page max-w-md">
    <header className="flex flex-col gap-4">
      <PageHeader titulo="Configurações" />
      {pronto
        ? <div className="agenda-ok flex flex-col gap-4">
          <p role="status" className="flex items-start gap-2"><span aria-hidden className="mt-0.5 text-ok"><IconCheck /></span><span>Pronto: seus clientes já conseguem agendar em <strong className="font-semibold">/b/{shop.slug}</strong>.</span></p>
          <div className="grid grid-cols-2 gap-2">
            <CopyButton texto={"/b/" + shop.slug} rotulo="Copiar link" variant="successSolid" className="w-full" />
            <ButtonLink href={"/b/" + shop.slug} variant="successOutline" className="w-full">Ver página</ButtonLink>
          </div>
        </div>
        : <p role="status" className="agenda-card text-body-sm text-text-2">Falta {falta} para o cliente poder agendar.</p>}
    </header>

    <section className="flex flex-col gap-4" aria-labelledby="foto">
      <h2 id="foto" className="text-h2">Foto</h2>
      <FotoConfig shopId={shop.id} inicial={shop.logo_url} />
    </section>

    <section className="flex flex-col gap-4" aria-labelledby="servicos">
      <h2 id="servicos" className="text-h2">Serviços</h2>
      <Servicos shopId={shop.id} inicial={services.data.map(s => ({ key: s.id, id: s.id, name: s.name, minutes: s.minutes, price: s.price === null ? null : Number(s.price), active: s.active, style_id: s.style_id }))} />
    </section>

    <section className="flex flex-col gap-4" aria-labelledby="expediente">
      <h2 id="expediente" className="text-h2">Expediente</h2>
      <DefaultWeek shopId={shop.id} configured={hours.data.length > 0} />
      <ul className="flex flex-col gap-2">
        {weekdays.map((_, i) => { const h = hours.data.find(x => x.weekday === i); return <HoursRow shopId={shop.id} key={`${i}-${h?.opens}-${h?.closes}`} weekday={i} hours={h} />; })}
      </ul>
      <p className="text-caption text-text-3">Horário de Brasília. Mudanças valem para novas reservas.</p>
    </section>

    <section className="flex flex-col gap-4 border-t border-line pt-8" aria-labelledby="plano">
      <h2 id="plano" className="text-h2">Plano</h2>
      {(() => { const ate = acessoAte(shop.created_at, shop.pago_ate); const d = diasRestantes(ate); return (
        <p className="text-body text-text-2">{shop.pago_ate ? "Acesso liberado" : "Teste grátis"} até <strong className="font-semibold text-text">{dataCurta(ate)}</strong>{d > 0 ? ` (faltam ${d} ${d === 1 ? "dia" : "dias"})` : ""}. Depois, plano de fundador: {PRECO_FUNDADOR} por mês, pago no Pix.</p>
      ); })()}
      <div className="flex flex-col gap-2 rounded-md border border-line bg-surface p-4">
        <p className="text-label uppercase tracking-wide text-text-3">Chave Pix (celular)</p>
        <p className="text-h3 text-text">{PIX_MOSTRA}</p>
        <CopyButton texto={PIX_CHAVE} rotulo="Copiar chave Pix" className="w-full" />
      </div>
    </section>

    <section className="flex flex-col gap-4 border-t border-line pt-8" aria-labelledby="indique">
      <h2 id="indique" className="text-h2">Indique um barbeiro</h2>
      <p className="text-body text-text-2">Mande seu link para outros barbeiros. A cada <strong className="font-semibold text-text">3 barbeiros que começarem a pagar</strong>, você ganha <strong className="font-semibold text-text">1 mês grátis</strong>.</p>
      <CopyButton texto={"/?indicacao=" + shop.slug} rotulo="Copiar link de indicação" className="w-full" />
    </section>

    <section className="flex flex-col gap-4 border-t border-line pt-8" aria-labelledby="conta">
      <h2 id="conta" className="text-h2">Conta</h2>
      {email && <p className="text-body text-text-2">Você entrou com <strong className="font-semibold text-text">{email}</strong>.</p>}
      <form action="/auth/signout" method="post">
        <Button type="submit" variant="danger" className="w-full">Sair da conta</Button>
      </form>
    </section>
  </main>;
}

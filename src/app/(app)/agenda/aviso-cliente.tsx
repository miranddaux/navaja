import { ButtonLink } from "@/components/Button";
import { IconCheck } from "@/components/Icons";
import { clock, shortDate, type Booking } from "@/lib/agenda";
import { waLink } from "@/lib/whatsapp";

const dia = (i: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date(i));

// Depois de remarcar ou cancelar, a própria agenda oferece avisar o cliente (o app não manda mensagem sozinho).
export function AvisoCliente({ b, tipo, shop, voltar }: { b: Booking; tipo: "alterado" | "cancelado"; shop: string; voltar: string }) {
  const primeiro = b.customer_name.split(" ")[0];
  const d = dia(b.starts_at);
  const cancelado = tipo === "cancelado";
  const texto = cancelado
    ? `Olá, ${primeiro}! Aqui é da ${shop}. Precisei cancelar seu horário de ${b.service_name} de ${shortDate(d)} às ${clock(b.starts_at)}. Posso te encaixar em outro horário?`
    : `Olá, ${primeiro}! Aqui é da ${shop}. Seu horário de ${b.service_name} ficou para ${shortDate(d)} às ${clock(b.starts_at)}. Está confirmado?`;
  return (
    <section className="agenda-ok flex flex-col gap-4" aria-label="Avisar o cliente">
      <p role="status" className="flex items-start gap-2 text-h4">
        <span aria-hidden className="mt-0.5 text-ok"><IconCheck /></span>
        {cancelado ? "Horário cancelado e liberado" : "Horário atualizado"}
      </p>
      <div className="grid grid-cols-2 gap-2">
        <ButtonLink href={waLink(b.phone!, texto)} target="_blank" rel="noreferrer" variant="successSolid" className="w-full">Avisar {primeiro}</ButtonLink>
        <ButtonLink href={voltar} variant="successOutline" className="w-full">Agora não</ButtonLink>
      </div>
    </section>
  );
}

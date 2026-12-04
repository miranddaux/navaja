import { ButtonLink } from "@/components/Button";
import { waLink } from "@/lib/whatsapp";

/** Página pública quando a barbearia está com o acesso vencido. */
export function AgendaIndisponivel({ nome, whatsapp }: { nome: string; whatsapp?: string | null }) {
  return (
    <main className="agenda-page max-w-md text-center">
      <header className="flex flex-col gap-2">
        <p className="text-card text-text-2">{nome}</p>
        <h1 className="text-h1">Agenda indisponível no momento</h1>
        <p className="text-body text-text-2">Os horários on-line desta barbearia estão pausados. Fale direto com ela para marcar.</p>
      </header>
      {whatsapp && <ButtonLink href={waLink(whatsapp)} target="_blank" rel="noreferrer" className="w-full">Falar com a barbearia</ButtonLink>}
    </main>
  );
}

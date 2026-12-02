import { ButtonLink } from "@/components/Button";

// Primeiro acesso do barbeiro: o que falta para o link público já receber agendamentos.
export function FaltaPouco({ temServico, temExpediente }: { temServico: boolean; temExpediente: boolean }) {
  return (
    <section aria-labelledby="falta" className="agenda-card">
      <h2 id="falta" className="text-h4">Falta pouco para receber agendamentos</h2>
      <ol className="flex flex-col gap-2 text-body-sm text-text-2">
        <li>{temServico ? "✓" : "1."} Cadastre um serviço (nome, duração e preço)</li>
        <li>{temExpediente ? "✓" : "2."} Defina o expediente da semana</li>
      </ol>
      <ButtonLink href="/configuracao" className="w-full">Configurar agora</ButtonLink>
    </section>
  );
}

import { Button, ButtonLink } from "@/components/Button";
import { CopyButton } from "@/components/CopyButton";
import { waLink } from "@/lib/whatsapp";
import { AVISO_DIAS, PIX_CHAVE, PIX_MOSTRA, PRECO_FUNDADOR, WHATS_SUPORTE, dataCurta } from "@/lib/assinatura";

function BlocoPix({ nome }: { nome: string }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2 rounded-md border border-line bg-surface p-4">
        <p className="text-label uppercase tracking-wide text-text-3">Chave Pix (celular)</p>
        <p className="text-h3 text-text">{PIX_MOSTRA}</p>
        <CopyButton texto={PIX_CHAVE} rotulo="Copiar chave Pix" className="w-full" />
      </div>
      <ButtonLink href={waLink(WHATS_SUPORTE, `Oi! Paguei o Navaja da ${nome}. Segue o comprovante:`)} target="_blank" rel="noreferrer" variant="secondary" className="w-full">
        Já paguei: enviar comprovante
      </ButtonLink>
    </div>
  );
}

/** Tela inteira quando o teste/pagamento venceu. */
export function AssinaturaVencida({ nome, ate }: { nome: string; ate: Date }) {
  return (
    <main className="agenda-page max-w-md">
      <header className="flex flex-col gap-2">
        <h1 className="text-h1">Seu acesso acabou em {dataCurta(ate)}</h1>
        <p className="text-body text-text-2">
          Para continuar usando a agenda da {nome}, pague o plano de fundador: <strong className="font-semibold text-text">{PRECO_FUNDADOR} por mês</strong>, preço congelado para sempre.
        </p>
      </header>
      <BlocoPix nome={nome} />
      <p className="text-caption text-text-3">Assim que o pagamento for confirmado, liberamos mais 30 dias. Seus clientes e horários continuam guardados.</p>
      <form action="/auth/signout" method="post">
        <Button type="submit" variant="ghost" className="w-full">Sair da conta</Button>
      </form>
    </main>
  );
}

/** Faixa de aviso nos últimos dias. */
export function AvisoAssinatura({ nome, dias, ate }: { nome: string; dias: number; ate: Date }) {
  if (dias > AVISO_DIAS) return null;
  return (
    <details className="border-b border-line bg-brand-subtle px-4 py-2 text-body-sm md:px-8">
      <summary className="cursor-pointer text-text">
        {dias <= 0 ? "Seu acesso vence hoje." : `Seu acesso vence em ${dias} ${dias === 1 ? "dia" : "dias"} (${dataCurta(ate)}).`}{" "}
        <span className="underline underline-offset-4">Ver como pagar</span>
      </summary>
      <div className="mx-auto flex max-w-md flex-col gap-4 py-4">
        <p className="text-text-2">Plano de fundador: <strong className="font-semibold text-text">{PRECO_FUNDADOR} por mês</strong>, preço congelado para sempre.</p>
        <BlocoPix nome={nome} />
      </div>
    </details>
  );
}

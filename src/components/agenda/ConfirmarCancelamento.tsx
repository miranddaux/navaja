"use client";
import { Button } from "../Button";
import { IconAlerta } from "../Icons";

/**
 * Painel de confirmação de cancelamento: o painel INTEIRO é vermelho (feedback de risco),
 * título e texto em branco (17:1), "Sim, cancelar" em vermelho cheio e "Manter" só com contorno.
 */
export function ConfirmarCancelamento({ titulo = "Cancelar e liberar este horário?", texto = "O horário volta a ficar disponível para outras pessoas.", ocupado, onConfirmar, onManter }: {
  titulo?: string; texto?: string; ocupado: boolean; onConfirmar: () => void; onManter: () => void;
}) {
  return (
    <div role="alertdialog" aria-label={titulo} className="flex flex-col gap-4 rounded-md border border-error/50 bg-error-bg p-4">
      <div className="flex items-start gap-2">
        <span aria-hidden className="mt-0.5 text-error"><IconAlerta /></span>
        <div className="flex flex-col gap-1">
          <p className="text-h4 text-text">{titulo}</p>
          <p className="text-body-sm text-text">{texto}</p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="dangerSolid" loading={ocupado} onClick={onConfirmar}>Sim, cancelar</Button>
        <Button variant="dangerOutline" disabled={ocupado} onClick={onManter}>Manter</Button>
      </div>
    </div>
  );
}

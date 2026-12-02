import type { ReactNode } from "react";
import { BotaoVoltar } from "./BotaoVoltar";

// Cabeçalho do Figma: botão "return" circular (44) + título h2.
export function PageHeader({ titulo, voltar, acao }: { titulo: string; voltar?: string; acao?: ReactNode }) {
  return (
    <header className="flex items-center justify-between gap-4">
      <div className="flex min-w-0 items-center gap-4">
        {voltar && <BotaoVoltar href={voltar} />}
        <h1 className={`truncate ${voltar ? "text-h2" : "text-h1"}`}>{titulo}</h1>
      </div>
      {acao}
    </header>
  );
}

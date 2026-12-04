"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/Button";
import { useToast } from "@/components/Toast";
import { createClient } from "@/lib/supabase/client";
import { AVISO_DIAS, dataCurta, diasRestantes } from "@/lib/assinatura";
import { waLink } from "@/lib/whatsapp";

const PRECO = 29.9;
const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
import type { AssinaturaDono } from "@/lib/dono";

function situacao(a: AssinaturaDono) {
  const d = diasRestantes(new Date(a.acesso_ate));
  if (d <= 0) return { rotulo: "Vencido", cor: "text-error" };
  return { rotulo: `${a.pago_ate ? "Pago" : "Teste"} · ${d} ${d === 1 ? "dia" : "dias"}`, cor: d <= 5 ? "text-brand" : "text-ok" };
}

/** Pix confirmado → +30 dias. Indicação: quando o indicado paga, dar +30 dias para quem indicou (mesmo botão, na linha dele). */
export function Assinaturas({ lista }: { lista: AssinaturaDono[] }) {
  const router = useRouter();
  const toast = useToast();
  const [ocupado, setOcupado] = useState<string | null>(null);

  async function liberar(a: AssinaturaDono, motivo: string) {
    if (!confirm(`Liberar +30 dias para ${a.nome} (${motivo})?`)) return;
    setOcupado(a.id);
    const db = createClient();
    const { data, error } = motivo === "pagou"
      ? await db.rpc("dono_liberar", { p_shop: a.id, p_dias: 30 })
      : await db.rpc("dono_premiar_indicacao", { p_shop: a.id });
    setOcupado(null);
    if (error) return toast("Não deu para liberar. Tente de novo.", "erro");
    toast(`${a.nome}: liberado até ${dataCurta(new Date(data as string))}.`);
    router.refresh();
  }

  const ativas = lista.filter((a) => diasRestantes(new Date(a.acesso_ate)) > 0);
  const pagantes = ativas.filter((a) => a.pago_ate).length;
  const resumo = [
    { rotulo: "Pagando", valor: String(pagantes) },
    { rotulo: "Em teste", valor: String(ativas.length - pagantes) },
    { rotulo: `Vencem em ${AVISO_DIAS} dias`, valor: String(ativas.filter((a) => diasRestantes(new Date(a.acesso_ate)) <= AVISO_DIAS).length) },
    { rotulo: "Vencidas", valor: String(lista.length - ativas.length) },
    { rotulo: "Receita do mês", valor: brl(pagantes * PRECO) },
    { rotulo: "Agendamentos (30 dias)", valor: String(lista.reduce((t, a) => t + Number(a.agendamentos_30d), 0)) },
  ];

  return (
    <section aria-labelledby="assinaturas" className="flex flex-col gap-4">
      <h2 id="assinaturas" className="text-h2">Assinaturas</h2>
      <ul className="grid grid-cols-2 gap-2 md:grid-cols-3 md:gap-4">
        {resumo.map((r) => (
          <li key={r.rotulo} className="flex flex-col gap-1 rounded-md border border-line bg-surface p-4">
            <span className="text-caption text-text-2">{r.rotulo}</span>
            <span className="text-h2 text-text">{r.valor}</span>
          </li>
        ))}
      </ul>
      <p className="text-body-sm text-text-2">30 dias grátis desde o cadastro. Recebeu o Pix? Toque em “Pagou +30”. A cada 3 indicados pagantes, aparece “Indicação +30” para quem indicou.</p>
      <ul className="flex flex-col gap-2">
        {lista.map((a) => {
          const s = situacao(a);
          return (
            <li key={a.id} className="flex flex-col gap-3 rounded-md border border-line bg-surface-1 p-4 md:flex-row md:items-center md:justify-between">
              <div className="flex flex-col gap-1">
                <p className="text-h4 text-text">{a.nome} <span className="text-caption text-text-3">/b/{a.slug}</span></p>
                <p className="text-body-sm text-text-2">
                  <span className={`font-semibold ${s.cor}`}>{s.rotulo}</span> · até {dataCurta(new Date(a.acesso_ate))} · desde {dataCurta(new Date(a.criada))}
                </p>
                {(

                  <p className="text-caption text-text-3">
                    {a.indicado_por && <>Indicado por /b/{a.indicado_por}. </>}
                    {a.indicacoes > 0 && <>Indicou {a.indicacoes} ({a.indicados_pagantes} pagando, {a.premios} {a.premios === 1 ? "mês ganho" : "meses ganhos"}). </>}
                    {a.agendamentos_30d} agendamentos em 30 dias.
                  </p>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {a.whatsapp && <a href={waLink(a.whatsapp, `Oi! Aqui é do Navaja.`)} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center rounded-md border border-line bg-surface-3 px-4 text-button text-text hover:bg-surface-4">WhatsApp</a>}
                <Button onClick={() => liberar(a, "pagou")} loading={ocupado === a.id} className="flex-1 md:flex-none">Pagou +30</Button>
                {Math.floor(a.indicados_pagantes / 3) > a.premios && <Button variant="secondary" onClick={() => liberar(a, "prêmio de indicação")} disabled={ocupado === a.id} className="flex-1 md:flex-none">Indicação +30</Button>}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

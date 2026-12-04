"use client";

import { useState } from "react";
import { Button, ButtonLink } from "@/components/Button";
import { BannerNevou } from "@/components/BannerNevou";
import { CardEstilo } from "@/components/CardEstilo";
import SemFoto from "./sem-foto";
import { ESTILOS, temFoto } from "@/lib/catalog";
import { brl } from "@/lib/precos";
import { waLink } from "@/lib/whatsapp";

// Página do QR sem IA (piloto): mostra os estilos do Réveillon nos manequins, com preço,
// "Quero esse!" (WhatsApp da barbearia) e "Agendar". Quem não sabe qual escolher vai para a sugestão por rosto.
export default function Vitrine(p: { slug: string; nome: string; precos: Record<string, number>; whatsapp: string | null }) {
  const [porRosto, setPorRosto] = useState(false);
  const estilos = ESTILOS.filter((e) => e.categoria === "fim-de-ano" && temFoto(e.id));

  return (
    <main className="mx-auto flex w-full max-w-[448px] flex-1 flex-col gap-8 px-4 pb-12 pt-8 sm:max-w-3xl">
      <BannerNevou nome={p.nome} />
      {porRosto ? (
        <SemFoto slug={p.slug} nome={p.nome} precos={p.precos} whatsapp={p.whatsapp} onVoltar={() => setPorRosto(false)} voltarTexto="Voltar para os estilos" />
      ) : (
        <>
          <div className="flex flex-col gap-2">
            <h2 className="text-h2">Escolha o seu estilo</h2>
            <p className="text-body text-text-2">Veja como cada visual fica e fale com a {p.nome}.</p>
          </div>
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {estilos.map((e) => (
              <CardEstilo key={e.id} id={e.id} tom={e.tom} nome={e.nome}>
                {p.precos[e.id] != null && <p className="text-h4 text-text">{brl(p.precos[e.id])}</p>}
                {p.whatsapp ? (
                  <Button size="sm" className="mt-1 w-full"
                    onClick={() => window.open(waLink(p.whatsapp!, `Oi! Vi o ${e.nome} na ${p.nome} e quero esse!`), "_blank")}>
                    Quero esse!
                  </Button>
                ) : (
                  <ButtonLink href={`/b/${p.slug}?estilo=${e.id}`} size="sm" className="mt-1 w-full">Quero esse!</ButtonLink>
                )}
              </CardEstilo>
            ))}
          </ul>
          <div className="flex flex-col gap-2">
            <ButtonLink href={`/b/${p.slug}`} variant="secondary" className="w-full">Agendar horário</ButtonLink>
            <Button type="button" variant="ghost" size="md" onClick={() => setPorRosto(true)}>Não sabe qual? Veja pelo formato do rosto</Button>
          </div>
        </>
      )}
    </main>
  );
}

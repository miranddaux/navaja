"use client";
import { useCallback, useState } from "react";
import { Button, ButtonLink } from "@/components/Button";
import { AnaliseRosto } from "@/components/AnaliseRosto";
import { CardRosto } from "@/components/CardRosto";
import { FotoEstilo } from "@/components/FotoEstilo";
import { COMPRIMENTOS, FORMATOS, sugestoesPorRosto, type Comprimento, type FormatoRosto } from "@/lib/catalog";
import { brl } from "@/lib/precos";

type Etapa = "escolher" | "camera" | "resultado";

// Telas 06 (escolher formato), 07 (analisar pela câmera) e 08 (sugestões) do Figma, para o barbeiro usar na cadeira.
// Não guarda nada: é uma ferramenta de apoio, sem dados do cliente no banco.
export function FluxoRosto({ precos, servicoDoEstilo }: { precos: Record<string, number>; servicoDoEstilo: Record<string, string> }) {
  const [etapa, setEtapa] = useState<Etapa>("escolher");
  const [formato, setFormato] = useState<FormatoRosto | null>(null);
  const [comprimento, setComprimento] = useState<Comprimento | null>(null);
  const [nome, setNome] = useState("");
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const [detectado, setDetectado] = useState(false);

  const aoDetectar = useCallback((f: FormatoRosto) => { setFormato(f); setDetectado(true); setEtapa("escolher"); }, []);
  const aoManual = useCallback(() => setEtapa("escolher"), []);

  if (etapa === "camera") return (
    <section className="flex flex-col gap-6" aria-labelledby="t-camera">
      <h2 id="t-camera" className="text-h3">Aponte para o rosto do cliente</h2>
      <AnaliseRosto onFormato={aoDetectar} onManual={aoManual} />
    </section>
  );

  if (etapa === "resultado" && formato) {
    const lista = sugestoesPorRosto(formato, comprimento);
    const ativo = escolhido && lista.some((e) => e.id === escolhido) ? escolhido : lista[0]?.id;
    const nomeFormato = FORMATOS.find((f) => f.id === formato)!.nome.toLowerCase();
    const alvo = servicoDoEstilo[ativo ?? ""];
    const href = `/agenda/nova?${new URLSearchParams({ ...(alvo ? { servico: alvo } : {}), ...(nome.trim() ? { nome: nome.trim().slice(0, 80) } : {}) })}`;
    return (
      <section className="flex flex-col gap-6" aria-labelledby="t-res">
        <div className="flex flex-col gap-4">
          <p className="flex w-fit items-center rounded-full border border-line bg-surface px-4 py-2 text-caption text-text-2">
            Para: <span className="ml-1 text-text">{nome.trim() ? `${nome.trim()} · ` : ""}Rosto {nomeFormato}</span>
          </p>
          <div className="flex flex-col gap-2">
            <h2 id="t-res" className="text-h2">Sugestões pra você</h2>
            <p className="text-body text-text-2">Toque no estilo que o cliente escolher.</p>
          </div>
        </div>
        <ul className="grid grid-cols-2 gap-2">
          {lista.map((e) => (
            <li key={e.id}>
              <button type="button" aria-pressed={ativo === e.id} onClick={() => setEscolhido(e.id)}
                className={`flex w-full flex-col gap-2 rounded-md border p-3 text-left transition active:scale-[0.98] ${ativo === e.id ? "selecionado" : "border-line bg-surface-1 hover:border-border-strong"}`}>
                <FotoEstilo id={e.id} tom={e.tom} className="aspect-square rounded-sm" />
                <span className={`text-card ${ativo === e.id ? "text-bg" : "text-text"}`}>{e.nome}</span>
                <span className={`text-h4 ${ativo === e.id ? "text-bg" : "text-text-2"}`}>{precos[e.id] != null ? brl(precos[e.id]) : "Sem preço"}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="flex flex-col gap-2">
          <ButtonLink href={href} className="w-full">Agendar horário</ButtonLink>
          {!alvo && <p className="text-center text-caption text-text-2">Dica: em Configurações, ligue um serviço a este estilo para já vir preenchido.</p>}
          <Button variant="ghost" className="self-center" onClick={() => setEtapa("escolher")}>Voltar</Button>
        </div>
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-8" aria-labelledby="t-escolher">
      <div className="flex flex-col gap-2">
        <h2 id="t-escolher" className="text-h3">Selecione o tipo de rosto do cliente</h2>
        {detectado && formato && <p role="status" className="text-body-sm text-text-2">A câmera estimou rosto {FORMATOS.find((f) => f.id === formato)!.nome.toLowerCase()}. Confirme ou troque abaixo.</p>}
      </div>
      <div className="grid grid-cols-2 gap-2" role="group" aria-labelledby="t-escolher">
        {FORMATOS.map((f) => <CardRosto key={f.id} formato={f.id} nome={f.nome} selecionado={formato === f.id} onSelecionar={() => { setFormato(f.id); setDetectado(false); }} />)}
      </div>
      <div className="flex flex-col gap-2" role="group" aria-label="Comprimento">
        <p className="text-label text-text-2">Comprimento</p>
        <div className="flex gap-2">
          {COMPRIMENTOS.map((c) => (
            <button key={c.id} type="button" aria-pressed={comprimento === c.id} onClick={() => setComprimento(comprimento === c.id ? null : c.id)}
              className={`h-10 rounded-full border px-4 text-caption transition ${comprimento === c.id ? "selecionado" : "border-line bg-surface text-text-2 hover:border-border-strong"}`}>{c.nome}</button>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-4 text-caption text-text-3" aria-hidden><span className="h-px flex-1 bg-line" />Ou<span className="h-px flex-1 bg-line" /></div>
        <button type="button" onClick={() => setEtapa("camera")}
          className="flex flex-col items-center gap-2 rounded-md border border-dashed border-line px-4 py-6 text-center transition hover:border-brand hover:bg-brand-subtle active:scale-[0.99]">
          <svg aria-hidden width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="text-brand"><path d="M4 8a2 2 0 012-2h1.5l1.2-2h6.6l1.2 2H18a2 2 0 012 2v9a2 2 0 01-2 2H6a2 2 0 01-2-2V8z" /><circle cx="12" cy="13" r="3.5" /></svg>
          <span className="text-h4">Analisar pelo rosto</span>
          <span className="text-body-sm text-text-2">A IA detecta o formato automaticamente</span>
        </button>
      </div>
      <label className="agenda-label"><span>Nome do cliente <span className="font-normal text-text-3">(opcional)</span></span>
        <input className="agenda-input" value={nome} maxLength={80} onChange={(e) => setNome(e.target.value)} placeholder="Para já levar ao agendamento" autoComplete="off" />
      </label>
      <p className="text-caption text-text-2">A IA analisa a compatibilidade e sugere os melhores cortes para o formato escolhido.</p>
      <Button className="w-full" disabled={!formato} onClick={() => { setEscolhido(null); setEtapa("resultado"); }}>Ver sugestões</Button>
    </section>
  );
}

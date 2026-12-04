"use client";
import { useCallback, useState } from "react";
import { Button, ButtonLink } from "@/components/Button";
import { AnaliseRosto } from "@/components/AnaliseRosto";
import { CardRosto } from "@/components/CardRosto";
import { FotoEstilo } from "@/components/FotoEstilo";
import { COMPRIMENTOS, FORMATOS, TEXTURAS, VISUAIS, recomendar, type Comprimento, type FormatoRosto, type Textura, type Visual } from "@/lib/catalog";
import { PROVA_IA } from "@/lib/recursos";
import { brl } from "@/lib/precos";

type Etapa = "escolher" | "camera" | "resultado";

// Telas 06 (escolher formato), 07 (analisar pela câmera) e 08 (sugestões) do Figma, para o barbeiro usar na cadeira.
// Não guarda nada: é uma ferramenta de apoio, sem dados do cliente no banco.
export function FluxoRosto({ precos, servicoDoEstilo }: { precos: Record<string, number>; servicoDoEstilo: Record<string, string> }) {
  const [etapa, setEtapa] = useState<Etapa>("escolher");
  const [formato, setFormato] = useState<FormatoRosto | null>(null);
  const [comprimento, setComprimento] = useState<Comprimento | null>(null);
  const [textura, setTextura] = useState<Textura | null>(null);
  const [visual, setVisual] = useState<Visual | null>(null);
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

  if (etapa === "resultado") {
    const lista = recomendar({ formato, comprimento, textura, visual });
    const ativo = escolhido && lista.some((e) => e.id === escolhido) ? escolhido : lista[0]?.id;
    const resumo = [
      formato && `Rosto ${FORMATOS.find((f) => f.id === formato)!.nome.toLowerCase()}`,
      textura && TEXTURAS.find((t) => t.id === textura)!.nome,
      comprimento && COMPRIMENTOS.find((c) => c.id === comprimento)!.nome,
      visual && VISUAIS.find((v) => v.id === visual)!.nome,
    ].filter(Boolean).join(" · ");
    const alvo = servicoDoEstilo[ativo ?? ""];
    const href = `/agenda/nova?${new URLSearchParams({ ...(alvo ? { servico: alvo } : {}), ...(nome.trim() ? { nome: nome.trim().slice(0, 80) } : {}) })}`;
    return (
      <section className="flex flex-col gap-6" aria-labelledby="t-res">
        <div className="flex flex-col gap-4">
          <p className="flex w-fit items-center rounded-full border border-line bg-surface px-4 py-2 text-caption text-text-2">
            Para: <span className="ml-1 text-text">{nome.trim() ? `${nome.trim()} · ` : ""}{resumo}</span>
          </p>
          <div className="flex flex-col gap-2">
            <h2 id="t-res" className="text-h2">Sugestões pra você</h2>
            <p className="text-body text-text-2">{lista.length ? "Só aparece o que funciona com o que você marcou. Toque no estilo que o cliente escolher." : "Nenhum estilo do catálogo combina com tudo isso. Volte e tire um dos filtros."}</p>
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
                {e.motivos.length > 0 && <span className={`text-caption ${ativo === e.id ? "text-bg" : "text-text-3"}`}>{e.motivos.join(" · ")}</span>}
              </button>
            </li>
          ))}
        </ul>
        <div className="flex flex-col gap-2">
          {lista.length > 0 && <ButtonLink href={href} className="w-full">Agendar horário</ButtonLink>}
          {lista.length > 0 && !alvo && <p className="text-center text-caption text-text-2">Dica: em Configurações, ligue um serviço a este estilo para já vir preenchido.</p>}
          <Button variant="ghost" className="self-center" onClick={() => setEtapa("escolher")}>Voltar</Button>
        </div>
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-8" aria-labelledby="t-escolher">
      <div className="flex flex-col gap-2">
        <h2 id="t-escolher" className="text-h3">Formato do rosto do cliente</h2>
        {detectado && formato && <p role="status" className="text-body-sm text-text-2">A câmera estimou rosto {FORMATOS.find((f) => f.id === formato)!.nome.toLowerCase()}. Confirme ou troque abaixo.</p>}
      </div>
      <div className="grid grid-cols-2 gap-2" role="group" aria-labelledby="t-escolher">
        {FORMATOS.map((f) => <CardRosto key={f.id} formato={f.id} nome={f.nome} selecionado={formato === f.id} onSelecionar={() => { setFormato(f.id); setDetectado(false); }} />)}
      </div>
      <Pilulas titulo="Tipo de cabelo" opcoes={TEXTURAS} valor={textura} onMudar={setTextura} />
      <Pilulas titulo="Comprimento" opcoes={COMPRIMENTOS} valor={comprimento} onMudar={setComprimento} />
      <Pilulas titulo="Visual" opcoes={VISUAIS} valor={visual} onMudar={setVisual} />
      {PROVA_IA && (
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-4 text-caption text-text-3" aria-hidden><span className="h-px flex-1 bg-line" />Ou<span className="h-px flex-1 bg-line" /></div>
          <button type="button" onClick={() => setEtapa("camera")}
            className="flex flex-col items-center gap-2 rounded-md border border-dashed border-line px-4 py-6 text-center transition hover:border-brand hover:bg-brand-subtle active:scale-[0.99]">
            <span className="text-h4">Analisar pelo rosto</span>
            <span className="text-body-sm text-text-2">A câmera estima o formato automaticamente</span>
          </button>
        </div>
      )}
      <label className="agenda-label"><span>Nome do cliente <span className="font-normal text-text-3">(opcional)</span></span>
        <input className="agenda-input" value={nome} maxLength={80} onChange={(e) => setNome(e.target.value)} placeholder="Para já levar ao agendamento" autoComplete="off" />
      </label>
      <p className="text-caption text-text-2">Marque o que souber. Mostramos só os estilos que funcionam com o que você marcou, do que mais combina para o que menos combina.</p>
      <Button className="w-full" disabled={!formato && !textura && !comprimento && !visual} onClick={() => { setEscolhido(null); setEtapa("resultado"); }}>Ver sugestões</Button>
    </section>
  );
}

function Pilulas<T extends string>({ titulo, opcoes, valor, onMudar }: { titulo: string; opcoes: { id: T; nome: string }[]; valor: T | null; onMudar: (v: T | null) => void }) {
  return (
    <div className="flex flex-col gap-2" role="group" aria-label={titulo}>
      <p className="text-label text-text-2">{titulo}</p>
      <div className="flex flex-wrap gap-2">
        {opcoes.map((o) => (
          <button key={o.id} type="button" aria-pressed={valor === o.id} onClick={() => onMudar(valor === o.id ? null : o.id)}
            className={`h-10 rounded-full border px-4 text-caption transition ${valor === o.id ? "selecionado" : "border-line bg-surface text-text-2 hover:border-border-strong"}`}>{o.nome}</button>
        ))}
      </div>
    </div>
  );
}

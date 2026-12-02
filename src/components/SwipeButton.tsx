"use client";
import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

const BOLA = 48; // diâmetro da bola
const BORDA = 8; // folga igual (cima, baixo e lados) entre a bola/preenchimento e a borda do trilho
const LIMITE = 0.85; // quanto do caminho precisa percorrer para valer

const Tesoura = () => (
  <svg aria-hidden width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 7a3 3 0 1 0 6 0a3 3 0 1 0 -6 0" /><path d="M3 17a3 3 0 1 0 6 0a3 3 0 1 0 -6 0" /><path d="M8.6 8.6l10.4 10.4" /><path d="M8.6 15.4l10.4 -10.4" />
  </svg>
);
const Seta = ({ nivel }: { nivel: 0 | 1 | 2 }) => (
  <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
    className={`${["text-text-off", "text-text-3", "text-text"][nivel]} motion-safe:animate-pulse`} style={{ animationDelay: `${nivel * 180}ms` }}><path d="m9 6 6 6-6 6" /></svg>
);

/**
 * Botão de arrastar (Figma, tela 0): a bola com a tesoura corre para a direita; o caramelo acompanha.
 * Passou de 85% do caminho = confirma. Soltou antes = volta. Teclado/leitor de tela: Enter ou Espaço confirmam.
 */
export function SwipeButton({ rotulo, onConcluir }: { rotulo: string; onConcluir: () => void }) {
  const trilho = useRef<HTMLDivElement>(null);
  const [x, setX] = useState(0);
  const [arrastando, setArrastando] = useState(false);
  const [feito, setFeito] = useState(false);
  const [dica, setDica] = useState(false);
  const origem = useRef({ ponteiro: 0, x: 0, moveu: false });
  const maximo = () => (trilho.current?.clientWidth ?? 280) - BOLA - BORDA * 2;

  function concluir() {
    if (feito) return;
    setX(maximo());
    setFeito(true);
    onConcluir();
  }
  function aoPressionar(e: PointerEvent<HTMLButtonElement>) {
    if (feito) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    origem.current = { ponteiro: e.clientX, x, moveu: false };
    setArrastando(true);
  }
  function aoMover(e: PointerEvent<HTMLButtonElement>) {
    if (!arrastando) return;
    const dx = e.clientX - origem.current.ponteiro;
    if (Math.abs(dx) > 4) origem.current.moveu = true;
    setX(Math.min(Math.max(origem.current.x + dx, 0), maximo()));
  }
  function aoSoltar() {
    if (!arrastando) return;
    setArrastando(false);
    if (x >= maximo() * LIMITE) concluir();
    else {
      setX(0);
      if (!origem.current.moveu) { setDica(true); setTimeout(() => setDica(false), 1600); } // toque sem arrastar: mostra a dica
    }
  }
  function aoTeclar(e: KeyboardEvent<HTMLButtonElement>) {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); concluir(); }
  }

  return (
    <div ref={trilho} className="relative flex h-[66px] items-center overflow-hidden rounded-full border border-brand-pressed/70 bg-bg/60 backdrop-blur-sm" style={{ padding: BORDA }}>
      {/* preenchimento caramelo: cobre o rótulo e acompanha a bola */}
      <div aria-hidden className={`absolute flex items-center rounded-full bg-brand ${arrastando ? "" : "transition-[min-width] duration-200 ease-out"}`}
        style={{ top: BORDA, bottom: BORDA, left: BORDA, minWidth: x + BOLA }}>
        <span className="whitespace-nowrap pl-[60px] pr-6 text-button text-bg">{dica ? "Arraste para a direita" : rotulo}</span>
      </div>
      <button type="button" aria-label={`${rotulo}. Arraste para a direita ou pressione Enter.`}
        onPointerDown={aoPressionar} onPointerMove={aoMover} onPointerUp={aoSoltar} onPointerCancel={aoSoltar} onKeyDown={aoTeclar}
        className={`relative z-10 flex shrink-0 cursor-grab touch-none items-center justify-center rounded-full border border-brand-pressed/60 bg-bg text-brand active:cursor-grabbing ${arrastando ? "" : "transition-transform duration-200 ease-out"}`}
        style={{ width: BOLA, height: BOLA, transform: `translateX(${x}px)` }}>
        <Tesoura />
      </button>
      <span aria-hidden className={`ml-auto flex items-center gap-0.5 pr-4 transition-opacity ${x > 8 ? "opacity-0" : ""}`}>
        <Seta nivel={0} /><Seta nivel={1} /><Seta nivel={2} />
      </span>
    </div>
  );
}

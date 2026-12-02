"use client";
import { useEffect, useRef, useState } from "react";
import { Button } from "./Button";
import type { FormatoRosto } from "@/lib/catalog";
import { classificar, consolidar, defrente, medir, type Medidas } from "@/lib/rosto";
import { criarDetector } from "@/lib/rosto-detector";

const AMOSTRAS = 12; // leituras seguidas e boas antes de decidir (~1,5 s)

type Props = { onFormato: (f: FormatoRosto) => void; onManual: () => void };

// Tela 07 do Figma: aponta a câmera, mede o rosto no próprio aparelho e devolve o formato.
// Nada é gravado nem enviado: o vídeo nunca sai do aparelho (regra de LGPD do projeto).
export function AnaliseRosto({ onFormato, onManual }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const [status, setStatus] = useState("Iniciando a câmera…");
  const [erro, setErro] = useState("");
  const [frente, setFrente] = useState(false); // false = câmera de trás (apontar para o cliente)
  const [progresso, setProgresso] = useState(0);

  useEffect(() => {
    let fim = false;
    let raf = 0;
    let stream: MediaStream | null = null;
    let detector: Awaited<ReturnType<typeof criarDetector>> | null = null;

    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error("sem-camera");
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: frente ? "user" : "environment", width: { ideal: 640 } },
          audio: false,
        });
        if (fim) return;
        const el = video.current!;
        el.srcObject = stream;
        await el.play();
        setStatus("Carregando o analisador…");
        detector = await criarDetector("VIDEO");
        if (fim) return;
        setStatus("Aguardando posicionamento…");

        const lidas: Medidas[] = [];
        let ultimo = 0;
        const passo = (agora: number) => {
          if (fim) return;
          raf = requestAnimationFrame(passo);
          if (agora - ultimo < 120 || el.readyState < 2) return;
          ultimo = agora;
          const r = detector!.detectForVideo(el, agora);
          const rosto = r.faceLandmarks[0];
          const m = rosto && medir(rosto, el.videoWidth, el.videoHeight);
          let msg = "Aguardando posicionamento…";
          let bom = false;
          if (m && rosto) {
            const nariz = rosto[1];
            const largura = Math.abs(rosto[454].x - rosto[234].x);
            if (!defrente(m)) msg = "Peça para olhar de frente";
            else if (largura < 0.22) msg = "Chegue mais perto";
            else if (largura > 0.7) msg = "Afaste um pouco";
            else if (Math.abs(nariz.x - 0.5) > 0.2 || Math.abs(nariz.y - 0.5) > 0.25) msg = "Centralize o rosto na moldura";
            else { msg = "Segure assim…"; bom = true; }
          }
          if (bom) lidas.push(m!); else lidas.length = 0;
          setStatus(msg);
          setProgresso(lidas.length / AMOSTRAS);
          if (lidas.length >= AMOSTRAS) {
            fim = true;
            onFormato(classificar(consolidar(lidas)));
          }
        };
        raf = requestAnimationFrame(passo);
      } catch (e) {
        if (fim) return;
        const nome = e instanceof Error ? e.name : "";
        setErro(nome === "NotAllowedError" ? "A câmera está bloqueada. Libere o acesso no navegador ou escolha o formato manualmente."
          : nome === "NotFoundError" || (e instanceof Error && e.message === "sem-camera") ? "Não encontrei uma câmera neste aparelho. Escolha o formato manualmente."
            : "Não consegui iniciar a análise. Escolha o formato manualmente.");
      }
    })();

    return () => {
      fim = true;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
      detector?.close();
    };
  }, [frente, onFormato]);

  const canto = "absolute size-5 border-brand";
  return (
    <div className="flex flex-col gap-4">
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg border border-line bg-surface">
        <video ref={video} playsInline muted aria-label="Câmera apontada para o cliente"
          className="size-full object-cover" style={{ transform: frente ? "scaleX(-1)" : undefined }} />
        <span aria-hidden className={`${canto} left-4 top-4 rounded-tl-sm border-l-2 border-t-2`} />
        <span aria-hidden className={`${canto} right-4 top-4 rounded-tr-sm border-r-2 border-t-2`} />
        <span aria-hidden className={`${canto} bottom-4 left-4 rounded-bl-sm border-b-2 border-l-2`} />
        <span aria-hidden className={`${canto} bottom-4 right-4 rounded-br-sm border-b-2 border-r-2`} />
        <span aria-hidden className="absolute inset-x-4 top-1/2 h-px bg-brand/40" />
      </div>
      {erro ? <p role="alert" className="agenda-erro">{erro}</p> : (
        <div className="flex flex-col gap-2" role="status" aria-live="polite">
          <div className="flex items-center gap-2 text-body-sm text-text-2">
            <span aria-hidden className="flex gap-1">{[0, 1, 2].map((i) => <span key={i} className="size-1.5 animate-pulse rounded-full bg-brand" style={{ animationDelay: `${i * 150}ms` }} />)}</span>
            {status}
          </div>
          <div aria-hidden className="h-1 overflow-hidden rounded-full bg-surface-3"><div className="h-full bg-brand transition-all" style={{ width: `${progresso * 100}%` }} /></div>
        </div>
      )}
      <p className="text-caption text-text-3">A imagem fica só neste aparelho. Nada é gravado nem enviado.</p>
      <div className="flex flex-wrap items-center gap-2">
        {!erro && <Button variant="secondary" onClick={() => setFrente((v) => !v)}>Trocar câmera</Button>}
        <Button variant="ghost" onClick={onManual}>Escolher o formato manualmente</Button>
      </div>
    </div>
  );
}

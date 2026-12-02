"use client";
import { useRef, useState } from "react";
import { Button } from "./Button";
import { IconCamera } from "./Icons";
import { createClient } from "@/lib/supabase/client";

const LADO = 512; // tamanho de celular: leve e suficiente para um círculo de 64–96 px

// Reduz a foto no próprio aparelho (cortando no centro, quadrada) antes de enviar.
async function reduzir(arquivo: File): Promise<Blob> {
  const bmp = await createImageBitmap(arquivo);
  const lado = Math.min(bmp.width, bmp.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = Math.min(LADO, lado);
  canvas.getContext("2d")!.drawImage(bmp, (bmp.width - lado) / 2, (bmp.height - lado) / 2, lado, lado, 0, 0, canvas.width, canvas.height);
  bmp.close();
  return await new Promise((ok, falha) => canvas.toBlob(b => (b ? ok(b) : falha(new Error("sem imagem"))), "image/jpeg", 0.85));
}

// Foto opcional da barbearia (barbeiro, fachada ou logo): a pessoa escolhe. Envia para a pasta pública "barbearia".
export function FotoBarbearia({ inicial, onMudar, aoSalvar }: {
  inicial?: string | null;
  onMudar?: (url: string | null) => void;
  /** Em Configurações: grava o endereço no perfil da barbearia. Devolve false se não gravou. */
  aoSalvar?: (url: string | null) => Promise<boolean>;
}) {
  const [url, setUrl] = useState<string | null>(inicial ?? null);
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState("");
  const input = useRef<HTMLInputElement>(null);

  async function escolher(arquivo: File | undefined) {
    if (!arquivo) return;
    setErro("");
    if (!arquivo.type.startsWith("image/")) return setErro("Escolha uma imagem (JPG ou PNG).");
    setBusy(true);
    try {
      const db = createClient();
      const { data: { user } } = await db.auth.getUser();
      if (!user) return setErro("Entre de novo para enviar a foto.");
      const corpo = await reduzir(arquivo);
      const caminho = `${user.id}/foto.jpg`;
      const { error } = await db.storage.from("barbearia").upload(caminho, corpo, { upsert: true, contentType: "image/jpeg", cacheControl: "3600" });
      if (error) return setErro("Não deu para enviar a foto. Tente de novo.");
      const novo = `${db.storage.from("barbearia").getPublicUrl(caminho).data.publicUrl}?v=${Date.now()}`;
      if (aoSalvar && !(await aoSalvar(novo))) return setErro("A foto subiu, mas não ficou salva. Tente de novo.");
      setUrl(novo); onMudar?.(novo);
    } catch { setErro("Não deu para ler essa foto. Tente outra."); }
    finally { setBusy(false); if (input.current) input.current.value = ""; }
  }

  async function remover() {
    setBusy(true); setErro("");
    try {
      if (aoSalvar && !(await aoSalvar(null))) return setErro("Não deu para remover. Tente de novo.");
      setUrl(null); onMudar?.(null);
    } finally { setBusy(false); }
  }

  return <div className="flex items-center gap-4">
    <span className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-full border border-line bg-surface-3 text-text-3">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {url ? <img src={url} alt="Foto da barbearia" className="size-full object-cover" /> : <IconCamera />}
    </span>
    <div className="flex min-w-0 flex-col items-start gap-2">
      <input ref={input} type="file" accept="image/*" className="sr-only" tabIndex={-1} onChange={e => escolher(e.target.files?.[0])} />
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="secondary" loading={busy} onClick={() => input.current?.click()}>{url ? "Trocar foto" : "Escolher foto"}</Button>
        {url && !busy && <Button type="button" variant="ghost" onClick={remover}>Remover</Button>}
      </div>
      {erro ? <p role="alert" className="text-caption text-error">{erro}</p> : <p className="text-caption text-text-3">Pode ser você, a barbearia ou o logo.</p>}
    </div>
  </div>;
}

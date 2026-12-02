import "server-only";
import { createHash } from "node:crypto";
import { ESTILOS } from "./catalog";

// A chave da IA fica SÓ no servidor (nunca NEXT_PUBLIC_).
const MODEL = process.env.GEMINI_IMAGE_MODEL || "gemini-3.1-flash-image";

export function hashEntrada(imagemBase64: string, estiloId: string) {
  return createHash("sha256").update(estiloId).update(imagemBase64).digest("hex");
}

// Instrução em inglês (os modelos de imagem seguem melhor). Foco: mudar SÓ o cabelo e manter a pessoa idêntica,
// com cabelo que pareça real na foto original (luz, sombra e fios naturais).
const PROMPT_BASE =
  "Edit this photo of a real person. Change ONLY the hairstyle (and the hair color only if the style asks for it). " +
  "Keep EXACTLY the same: face, facial features, face shape, skin tone and skin texture, expression, eyes, eyebrows, " +
  "glasses or accessories, beard (unless the style includes a beard), ears, head pose and angle, clothing, background, lighting and framing. " +
  "Do not beautify, slim, smooth or retouch the skin. Keep the person's natural hair texture and hairline " +
  "(never straighten curls or coils unless the style asks for it). " +
  "The new hair must look like real hair in a real photograph: natural individual strands, realistic shadows and highlights that match " +
  "the lighting of the original photo, no cartoon or plastic look, no cut-out edges. " +
  "Output a photorealistic image with the same aspect ratio as the original photo.";

// Foto de referência do estilo (public/catalogo/<id>.jpg). Se não existir, gera só com o texto.
async function buscarReferencia(estiloId: string): Promise<{ data: string; mime: string } | null> {
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  if (!site) return null;
  try {
    const r = await fetch(`${site}/catalogo/${estiloId}.jpg`, { signal: AbortSignal.timeout(8_000) });
    if (!r.ok || !(r.headers.get("content-type") ?? "").startsWith("image/")) return null;
    return { data: Buffer.from(await r.arrayBuffer()).toString("base64"), mime: "image/jpeg" };
  } catch {
    return null;
  }
}

export async function gerarImagem(opts: {
  imagemBase64: string;
  mimeType: string;
  estiloNome: string;
  estiloId?: string;
}): Promise<{ base64: string; mimeType: string }> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("ia_nao_configurada");

  const ref = opts.estiloId ? await buscarReferencia(opts.estiloId) : null;
  const descricao = ESTILOS.find((e) => e.id === opts.estiloId)?.descricao;
  const estilo = `Hairstyle to apply: "${opts.estiloNome}"${descricao ? ` (${descricao})` : ""}.`;
  const instrucao = ref
    ? `${PROMPT_BASE} ${estilo} The SECOND image is ONLY a reference of the haircut and hair color, shown on a mannequin: copy the hairstyle and color only, never its face, skin, pose, lighting or background.`
    : `${PROMPT_BASE} ${estilo}`;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: instrucao },
              { inline_data: { mime_type: opts.mimeType, data: opts.imagemBase64 } },
              ...(ref ? [{ inline_data: { mime_type: ref.mime, data: ref.data } }] : []),
            ],
          },
        ],
      }),
      signal: AbortSignal.timeout(60_000),
    },
  );
  if (!res.ok) {
    // Resumo do erro do Google (sem dados sensíveis) para diagnóstico
    let detalhe = "";
    try { detalhe = String((await res.json())?.error?.message ?? "").slice(0, 180); } catch { /* sem corpo */ }
    throw new Error(`ia_erro_${res.status}${detalhe ? `: ${detalhe}` : ""}`);
  }
  const json = await res.json();
  const partes = json?.candidates?.[0]?.content?.parts ?? [];
  const img = partes.find((p: { inlineData?: unknown; inline_data?: unknown }) => p.inlineData || p.inline_data);
  const d = img?.inlineData ?? img?.inline_data;
  if (!d?.data) throw new Error("ia_sem_imagem");
  return { base64: d.data, mimeType: d.mimeType ?? d.mime_type ?? "image/png" };
}

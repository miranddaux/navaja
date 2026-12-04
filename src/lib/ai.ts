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

// Prompt pronto do "Nevou": SÓ pinta o cabelo de platinado. Corte, comprimento, formato e o resto da foto
// ficam idênticos, seja qual for a pessoa. (Pedido do Miranda em 04/12/2026: padronizar e sair certo.)
const SO_COR =
  "Edit this photo of a real person. This is a HAIR COLOR change only. " +
  "Do NOT change the haircut: keep exactly the same hair length, shape, volume, parting, hairline, fade and texture " +
  "(curly, coily, wavy or straight stays the same). Do NOT add or remove hair. " +
  "Keep EXACTLY the same face, facial features, skin tone and texture, expression, eyes, eyebrows, ears, head pose, clothing, " +
  "background, lighting and framing. Do not beautify or retouch the skin. " +
  "The new color must look like real bleached hair in a real photograph: individual strands, natural roots at the scalp, " +
  "shadows and highlights that follow the original lighting, no wig, helmet, cartoon or plastic look. " +
  "If the head is shaved or the hair is very short, color the visible stubble the same way. " +
  "Output a photorealistic image with the same aspect ratio as the original photo.";
const PLATINADO = "Color: icy platinum blonde, almost white, cool tone, no yellow or orange (the Brazilian 'nevou' look).";
const PROMPT_FIXO: Record<string, string> = {
  nevou: `${SO_COR} ${PLATINADO} Apply it to the hair on the head only. Do not change eyebrows or beard.`,
  "nevou-barba": `${SO_COR} ${PLATINADO} Apply it to the hair on the head AND to the beard and mustache, if the person has them. ` +
    "If there is no beard, do not create one: color only the head hair. Do not change eyebrows.",
};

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

// FLUX Kontext segue melhor instruções curtas e diretas (limite ~512 tokens).
const MANTER = "Keep the exact same person: same face, facial features, skin tone, expression, eyes, eyebrows, ears, head pose, clothing, background, lighting and framing. Photorealistic, natural hair strands.";
const PROMPT_FLUX: Record<string, string> = {
  nevou: `Change only the hair color on the head to icy platinum blonde, almost white, cool tone without yellow. Keep the exact same haircut, length, shape and hair texture. Do not change the beard. ${MANTER}`,
  "nevou-barba": `Change only the hair color to icy platinum blonde, almost white, cool tone without yellow, on the head hair and on the beard and mustache if present. Do not add a beard if there is none. Keep the exact same haircut, length, shape and hair texture. ${MANTER}`,
};

async function gerarComFlux(
  opts: { imagemBase64: string; mimeType: string; estiloNome: string; estiloId?: string },
  key: string,
): Promise<{ base64: string; mimeType: string }> {
  const descricao = ESTILOS.find((e) => e.id === opts.estiloId)?.descricao;
  const prompt = (opts.estiloId && PROMPT_FLUX[opts.estiloId]) ||
    `Change only the hairstyle to "${opts.estiloNome}"${descricao ? ` (${descricao})` : ""}. Keep the natural hair texture. ${MANTER}`;
  const res = await fetch("https://fal.run/fal-ai/flux-pro/kontext", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Key ${key}` },
    body: JSON.stringify({
      prompt,
      image_url: `data:${opts.mimeType};base64,${opts.imagemBase64}`,
      output_format: "jpeg",
      num_images: 1,
      sync_mode: true,
    }),
    signal: AbortSignal.timeout(90_000),
  });
  if (!res.ok) {
    let detalhe = "";
    try { const j = await res.json(); detalhe = String(j?.detail?.[0]?.msg ?? j?.detail ?? j?.error ?? "").slice(0, 180); } catch { /* sem corpo */ }
    throw new Error(`ia_erro_${res.status}${detalhe ? `: ${detalhe}` : ""}`);
  }
  const json = await res.json();
  const img = json?.images?.[0];
  const url: string | undefined = img?.url;
  if (!url) throw new Error("ia_sem_imagem");
  const m = /^data:([^;]+);base64,(.+)$/.exec(url);
  if (m) return { base64: m[2], mimeType: m[1] };
  const r = await fetch(url, { signal: AbortSignal.timeout(20_000) });
  if (!r.ok) throw new Error("ia_sem_imagem");
  return { base64: Buffer.from(await r.arrayBuffer()).toString("base64"), mimeType: r.headers.get("content-type") ?? img?.content_type ?? "image/jpeg" };
}

export async function gerarImagem(opts: {
  imagemBase64: string;
  mimeType: string;
  estiloNome: string;
  estiloId?: string;
}): Promise<{ base64: string; mimeType: string }> {
  // Com FAL_KEY no servidor, usa o FLUX Kontext (fal.ai); senão, o Gemini. (04/12/2026: cartão recusado no Google.)
  if (process.env.FAL_KEY) return gerarComFlux(opts, process.env.FAL_KEY);
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("ia_nao_configurada");

  // Estilos "só cor" (Nevou): prompt fixo, sem foto de referência, para sair sempre igual em qualquer rosto.
  const fixo = opts.estiloId ? PROMPT_FIXO[opts.estiloId] : undefined;
  const ref = !fixo && opts.estiloId ? await buscarReferencia(opts.estiloId) : null;
  const descricao = ESTILOS.find((e) => e.id === opts.estiloId)?.descricao;
  const estilo = `Hairstyle to apply: "${opts.estiloNome}"${descricao ? ` (${descricao})` : ""}.`;
  const instrucao = fixo
    ? fixo
    : ref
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

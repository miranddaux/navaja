// Catálogo estático da Entrega 1. Depois as fotos de referência entram em /public/catalogo.
export type Estilo = {
  id: string;
  nome: string;
  descricao: string;
  categoria: "fim-de-ano" | "cortes";
  tom: string; // cor de apoio do cartão (até termos as fotos)
  /** Estilos com simulação por selfie (IA). Os demais só entram nas recomendações por formato de rosto. */
  selfie?: boolean;
  /** Comprimentos em que o estilo funciona (filtro "Comprimento" da tela de sugestão por rosto). */
  comprimento?: Comprimento[];
  /** Tipos de cabelo em que o estilo fica bom. Sem a lista = funciona em todos. */
  textura?: Textura[];
};
export type Textura = "liso" | "ondulado" | "cacheado" | "crespo";
export const TEXTURAS: { id: Textura; nome: string }[] = [
  { id: "liso", nome: "Liso" },
  { id: "ondulado", nome: "Ondulado" },
  { id: "cacheado", nome: "Cacheado" },
  { id: "crespo", nome: "Crespo / afro" },
];
export type Visual = "discreto" | "cor";
export const VISUAIS: { id: Visual; nome: string }[] = [
  { id: "discreto", nome: "Discreto" },
  { id: "cor", nome: "Com cor" },
];
export type Comprimento = "curto" | "medio" | "longo";
export const COMPRIMENTOS: { id: Comprimento; nome: string }[] = [
  { id: "curto", nome: "Curto" },
  { id: "medio", nome: "Médio" },
  { id: "longo", nome: "Longo" },
];

export const ESTILOS: Estilo[] = [
  { id: "nevou", nome: "Nevou", descricao: "Cabelo platinado total. O visual da virada.", categoria: "fim-de-ano", tom: "#d9d6cf", selfie: true, comprimento: ["medio"] },
  { id: "nevou-barba", nome: "Nevou + barba", descricao: "Platinado combinando com a barba.", categoria: "fim-de-ano", tom: "#c9c4b8", selfie: true, comprimento: ["curto", "medio"] },
  { id: "reflexo-alinhado", nome: "Reflexo alinhado", descricao: "Mechas claras com corte bem definido.", categoria: "fim-de-ano", tom: "#b8a98a", comprimento: ["medio", "longo"] },
  { id: "loiro-pivete", nome: "Loiro pivete", descricao: "Loiro marcante, estilo de rua.", categoria: "fim-de-ano", tom: "#c9a24a", comprimento: ["curto", "medio"] },
  { id: "nevou-topete", nome: "Nevou topete", descricao: "Platinado com topo longo e volume.", categoria: "fim-de-ano", tom: "#d2cec4", comprimento: ["longo"], textura: ["liso", "ondulado", "cacheado"] },
  { id: "buzz-platinado", nome: "Buzz cut platinado", descricao: "Máquina baixa e cor platinada.", categoria: "fim-de-ano", tom: "#e4e1da", selfie: true, comprimento: ["curto"] },
  { id: "degrade", nome: "Degradê", descricao: "Clássico com transição suave.", categoria: "cortes", tom: "#6b5a4a", comprimento: ["curto", "medio"] },
  { id: "social", nome: "Social", descricao: "Corte limpo para o dia a dia.", categoria: "cortes", tom: "#58493c", comprimento: ["curto", "medio"], textura: ["liso", "ondulado", "cacheado"] },
  { id: "zero", nome: "Raspado (zero)", descricao: "Máquina zero, bem limpo.", categoria: "cortes", tom: "#4a4a4a", comprimento: ["curto"] },
  { id: "topete", nome: "Topete", descricao: "Volume no topo penteado para trás, laterais baixas.", categoria: "cortes", tom: "#5a4636", comprimento: ["medio", "longo"], textura: ["liso", "ondulado"] },
  { id: "undercut", nome: "Undercut", descricao: "Laterais bem curtas e topo mais longo, bem marcado.", categoria: "cortes", tom: "#4f4239", comprimento: ["medio"], textura: ["liso", "ondulado", "cacheado"] },
  { id: "americano", nome: "Americano", descricao: "Laterais afinadas e topo curto, prático e limpo.", categoria: "cortes", tom: "#52463c", comprimento: ["curto"] },
  { id: "moicano", nome: "Moicano degradê", descricao: "Faixa central com laterais em degradê.", categoria: "cortes", tom: "#4a3d33", comprimento: ["medio"] },
  { id: "buzz", nome: "Buzz cut", descricao: "Máquina baixa, zero complicação.", categoria: "cortes", tom: "#4a3f35", comprimento: ["curto"] },
];

import fotos from "./fotos-catalogo.json";

/** O app só mostra estilos que já têm foto em public/catalogo (lista gerada no build). */
// Fotos com manequim CLARO ficam escondidas até existir a versão escura (o escuro destaca a cor do cabelo; Miranda, 04/12/2026).
const SEM_FOTO_ESCURA: string[] = [];
export const temFoto = (id: string) => (fotos as string[]).includes(id) && !SEM_FOTO_ESCURA.includes(id);

export type FormatoRosto = "oval" | "quadrado" | "redondo" | "triangular" | "diamante" | "coracao";

export const FORMATOS: { id: FormatoRosto; nome: string }[] = [
  { id: "oval", nome: "Oval" },
  { id: "quadrado", nome: "Quadrado" },
  { id: "redondo", nome: "Redondo" },
  { id: "triangular", nome: "Triangular" },
  { id: "diamante", nome: "Diamante" },
  { id: "coracao", nome: "Coração" },
];

// Sugestões por formato (ponto de partida: validar com os barbeiros e ajustar aqui).
export const SUGESTOES: Record<FormatoRosto, string[]> = {
  oval: ["nevou", "degrade", "social", "reflexo-alinhado", "topete", "undercut"],
  quadrado: ["degrade", "buzz", "nevou-barba", "loiro-pivete", "americano", "undercut"],
  redondo: ["reflexo-alinhado", "degrade", "loiro-pivete", "social", "topete", "moicano"],
  triangular: ["social", "loiro-pivete", "nevou-barba", "reflexo-alinhado", "topete", "undercut"],
  diamante: ["social", "nevou", "reflexo-alinhado", "degrade", "undercut", "americano"],
  coracao: ["social", "nevou-barba", "degrade", "buzz-platinado", "americano", "topete"],
};

/** Até 4 estilos para o formato: primeiro os sugeridos que têm foto; se faltar, completa com outros que têm foto. */
export function sugestoesComFoto(formato: FormatoRosto, quantidade = 4) {
  const ids = SUGESTOES[formato].filter(temFoto);
  for (const e of ESTILOS) {
    if (ids.length >= quantidade) break;
    if (temFoto(e.id) && !ids.includes(e.id)) ids.push(e.id);
  }
  return ids.slice(0, quantidade).map((id) => ESTILOS.find((e) => e.id === id)!);
}

/** Como `sugestoesComFoto`, mas prioriza os estilos que combinam com o comprimento escolhido. */
export function sugestoesPorRosto(formato: FormatoRosto, comprimento?: Comprimento | null, quantidade = 4) {
  const base = sugestoesComFoto(formato, ESTILOS.length);
  if (!comprimento) return base.slice(0, quantidade);
  const serve = (e: Estilo) => e.comprimento?.includes(comprimento) ?? false;
  return [...base.filter(serve), ...base.filter((e) => !serve(e))].slice(0, quantidade);
}

export type Filtros = { formato?: FormatoRosto | null; comprimento?: Comprimento | null; textura?: Textura | null; visual?: Visual | null };
export type Recomendacao = Estilo & { motivos: string[] };

/**
 * Busca da sugestão por rosto: só mostra o que tem foto e o que funciona no tipo de cabelo e no visual escolhidos
 * (para não prometer um corte que não dá certo). Depois ordena pelo que mais combina: formato do rosto, comprimento.
 * Se nada sobrar, relaxa o comprimento antes de desistir.
 */
export function recomendar(f: Filtros, quantidade = 4): Recomendacao[] {
  const nomeF = f.formato ? FORMATOS.find((x) => x.id === f.formato)!.nome.toLowerCase() : "";
  const nomeT = f.textura ? TEXTURAS.find((x) => x.id === f.textura)!.nome.toLowerCase() : "";
  const servem = ESTILOS.filter((e) => temFoto(e.id)
    && (!f.textura || !e.textura || e.textura.includes(f.textura))
    && (!f.visual || (f.visual === "cor") === (e.categoria === "fim-de-ano")));
  const pontua = (e: Estilo) => {
    const i = f.formato ? SUGESTOES[f.formato].indexOf(e.id) : -1;
    return (i >= 0 ? 10 - i : 0) + (f.comprimento && e.comprimento?.includes(f.comprimento) ? 5 : 0);
  };
  return servem
    .map((e) => {
      const motivos: string[] = [];
      if (f.formato && SUGESTOES[f.formato].includes(e.id)) motivos.push(`Valoriza rosto ${nomeF}`);
      if (f.textura) motivos.push(`Fica bom em cabelo ${nomeT}`);
      if (f.comprimento && e.comprimento?.includes(f.comprimento)) motivos.push(`Dá para fazer com cabelo ${COMPRIMENTOS.find((c) => c.id === f.comprimento)!.nome.toLowerCase()}`);
      return { ...e, motivos, p: pontua(e) };
    })
    .sort((a, b) => b.p - a.p)
    .slice(0, quantidade)
    .map(({ p, ...e }) => { void p; return e; });
}

// Assinatura do piloto: 30 dias grátis, depois Pix manual. O dono libera +30 dias no /dono.
// Regras no banco: migration 20261204000100_assinatura.sql (o barbeiro não consegue mexer na própria data).
export const PRECO_FUNDADOR = "R$ 29,90";
export const PIX_CHAVE = "17992416121"; // telefone, só números (é o que o banco aceita colar)
export const PIX_MOSTRA = "(17) 99241-6121";
export const WHATS_SUPORTE = "5517992416121"; // "Já paguei" manda o comprovante para o Miranda
export const DIAS_TESTE = 30;
export const AVISO_DIAS = 5; // começa a avisar quando faltam 5 dias

export function acessoAte(criada: string, pagoAte: string | null): Date {
  const teste = new Date(Date.parse(criada) + DIAS_TESTE * 86_400_000);
  const pago = pagoAte ? new Date(pagoAte) : null;
  return pago && pago > teste ? pago : teste;
}

/** Dias inteiros que faltam (0 = vence hoje; negativo = vencido). */
export function diasRestantes(ate: Date, agora = new Date()): number {
  return Math.ceil((ate.getTime() - agora.getTime()) / 86_400_000);
}

export const dataCurta = (d: Date) =>
  new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", year: "numeric" }).format(d);

export const venceu = (ate: Date) => ate.getTime() <= Date.now();

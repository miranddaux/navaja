// Liga/desliga recursos sem apagar código. Lido no build (NEXT_PUBLIC_*): mudou, publique de novo.
// Prova virtual com selfie + IA: desligada no piloto (04/12/2026, decisão do Miranda). Para ligar:
// NEXT_PUBLIC_PROVA_IA=1 no .env.local + FAL_KEY ou GEMINI_API_KEY no Worker, e publicar.
export const PROVA_IA = process.env.NEXT_PUBLIC_PROVA_IA === "1";

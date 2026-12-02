// A pessoa que agenda não tem conta: o "login" dela é o link privado da reserva. Guardamos esse link
// só no aparelho dela (localStorage) para a página da barbearia lembrar do horário marcado.
const CHAVE = "navaja:reservas";
export type ReservaSalva = { t: string; s: string }; // t = token privado, s = slug da barbearia

function ler(): ReservaSalva[] {
  try {
    const v = JSON.parse(localStorage.getItem(CHAVE) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x?.t === "string" && typeof x?.s === "string") : [];
  } catch { return []; }
}
function gravar(lista: ReservaSalva[]) {
  try { localStorage.setItem(CHAVE, JSON.stringify(lista.slice(-10))); } catch { /* sem armazenamento: o link da reserva continua valendo */ }
}
export const reservasDaBarbearia = (slug: string) => ler().filter((r) => r.s === slug).slice(-3);
export function guardarReserva(slug: string, token: string) { gravar([...ler().filter((r) => r.t !== token), { t: token, s: slug }]); }
export function esquecerReserva(token: string) { gravar(ler().filter((r) => r.t !== token)); }

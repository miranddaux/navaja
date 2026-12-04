export type BarbeariaDono = {
  id: string; nome: string; slug: string; email: string; criada: string;
  saldo: number | null; cota: number | null; sims_mes: number; quer_mes: number;
};
export type PainelDono = {
  teto: number; custo_centavos: number; hoje: number; mes: number; falhas_mes: number; barbearias: BarbeariaDono[];
};

/** Assinatura de cada barbearia (rpc dono_assinaturas). */
export type AssinaturaDono = {
  id: string; nome: string; slug: string; criada: string; pago_ate: string | null; acesso_ate: string;
  indicado_por: string | null; indicacoes: number;
  whatsapp: string | null; indicados_pagantes: number; premios: number; agendamentos_30d: number;
};

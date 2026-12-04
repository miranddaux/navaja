"use client";
import { useEffect } from "react";

/** Link de indicação (?indicacao=<slug>): guarda por 60 dias para o cadastro da barbearia saber quem indicou. */
export function CapturaIndicacao() {
  useEffect(() => {
    const ind = new URLSearchParams(window.location.search).get("indicacao")?.toLowerCase();
    if (ind && /^[a-z0-9-]{3,40}$/.test(ind)) document.cookie = `navaja_ind=${ind}; Max-Age=${60 * 86400}; Path=/; SameSite=Lax`;
  }, []);
  return null;
}

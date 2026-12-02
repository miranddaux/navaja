"use client";
import { useRouter } from "next/navigation";
import { SwipeButton } from "./SwipeButton";

// Entrada da tela de boas-vindas: arrastar leva ao login (acesso por e-mail e código).
export function Entrar() {
  const router = useRouter();
  return <SwipeButton rotulo="Criar minha conta" onConcluir={() => router.push("/login?modo=criar")} />;
}

import type { ReactNode } from "react";
import { RodapeMarca } from "@/components/Logo";

// Páginas públicas: conteúdo da barbearia + a marca da Navaja no rodapé.
export default function Layout({ children }: { children: ReactNode }) {
  return <>{children}<RodapeMarca /></>;
}

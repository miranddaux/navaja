import { redirect } from "next/navigation";

// O painel (QR, interessados e créditos) vive dentro de Estilos > Resultados.
export default function PainelPage() {
  redirect("/fim-de-ano?vista=resultados");
}

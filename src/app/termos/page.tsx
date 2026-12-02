import { Legal } from "@/components/Legal";

export const metadata = { title: "Termos de Uso · Navaja" };

export default function Termos() {
  return <Legal titulo="Termos de Uso">
    <section><h2>O que é a Navaja</h2><p>Um aplicativo para barbeiros organizarem a agenda e mostrarem a clientes uma simulação de corte e cor feita por inteligência artificial.</p></section>
    <section><h2>Sua conta</h2><p>O acesso é por e-mail, com um código de 6 números. Você é responsável pelas informações que cadastra e pelos horários que marca.</p></section>
    <section><h2>A simulação é uma prévia</h2><p>A imagem gerada por IA é uma simulação e pode diferir do resultado real. O barbeiro confirma o melhor corte na cadeira.</p></section>
    <section><h2>Regras de uso</h2><ul><li>Use fotos só de pessoas que autorizaram.</li><li>Não use o app para enganar, assediar ou violar direitos de terceiros.</li><li>Podemos limitar o uso para proteger o serviço e controlar custos.</li></ul></section>
    <section><h2>Pagamentos</h2><p>Quando houver planos pagos, a cobrança será feita por um parceiro de pagamentos. A Navaja não guarda dados de cartão.</p></section>
    <section><h2>Créditos</h2><p>Ícone da navalha: &ldquo;razor&rdquo;, de Game-icons.net, licença CC BY 3.0 (github.com/game-icons/icons). Ícones de interface: Tabler Icons, licença MIT.</p></section>
    <section><h2>Mudanças</h2><p>Se estes termos mudarem de forma relevante, avisaremos no app.</p></section>
  </Legal>;
}

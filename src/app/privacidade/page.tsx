import { Legal } from "@/components/Legal";

export const metadata = { title: "Política de Privacidade · Navaja" };

export default function Privacidade() {
  return <Legal titulo="Política de Privacidade">
    <section><h2>O que guardamos</h2><ul>
      <li><strong>Barbeiro:</strong> e-mail, nome e WhatsApp da barbearia, serviços, expediente e agenda.</li>
      <li><strong>Cliente que agenda:</strong> nome e WhatsApp, usados só para atender e falar sobre o horário.</li>
      <li><strong>Cliente da prova virtual:</strong> nome e WhatsApp, só com autorização.</li>
    </ul></section>
    <section><h2>Fotos</h2><ul>
      <li>A foto só é enviada depois do seu consentimento.</li>
      <li>A foto original é apagada logo depois de gerar a simulação.</li>
      <li>A imagem gerada some em 30 dias, a menos que seja salva no perfil.</li>
      <li>Sempre existe um caminho sem foto.</li>
    </ul></section>
    <section><h2>Análise de rosto pela câmera</h2><p>É feita no próprio aparelho. O vídeo não é gravado nem enviado para nós.</p></section>
    <section><h2>Com quem compartilhamos</h2><p>Usamos serviços de terceiros para funcionar: banco de dados e login (Supabase), hospedagem (Cloudflare), geração de imagem (Google, só quando há foto) e envio de e-mail. Eles tratam os dados só para prestar o serviço.</p></section>
    <section><h2>Cartão</h2><p>A Navaja nunca guarda dados de cartão.</p></section>
    <section><h2>Seus direitos</h2><p>Você pode pedir acesso, correção ou exclusão dos seus dados (LGPD). Cliente: fale com a barbearia. Barbeiro: use o contato da Navaja informado no app.</p></section>
  </Legal>;
}

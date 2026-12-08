// Política de privacidade — RASCUNHO para revisão jurídica.
//
// O texto descreve os dados que o código realmente guarda (models/) e os
// serviços que ele realmente chama. Se uma fase futura passar a coletar outro
// dado ou usar outro serviço, esta página muda junto.
import type { Metadata } from "next";
import FolhaLegal, { type Clausula } from "@/components/plataforma/FolhaLegal";
import { metadataPlataforma } from "../metadataPlataforma";

export const metadata: Metadata = metadataPlataforma(
  "Privacidade — Azuos Convida",
  "Que dados o Azuos Convida guarda do anfitrião e dos convidados, para que servem, com quem são compartilhados e como pedir a exclusão."
);

const CLAUSULAS: Clausula[] = [
  {
    titulo: "1. Quem cuida dos seus dados",
    paragrafos: [
      "O Azuos Convida é um produto da Azuos Dev, que é a controladora dos dados tratados na plataforma. O nome e o contato do encarregado de dados entram aqui na revisão jurídica deste rascunho.",
    ],
  },
  {
    titulo: "2. O que guardamos do anfitrião",
    paragrafos: [
      "Do cadastro: nome, e-mail e, quando você entra com senha, a senha guardada só como hash — nunca em texto. Quando você entra com o Google, recebemos o nome, o e-mail e a foto da conta Google.",
      "Da festa: tudo que você digita no convite (nomes, data, locais, textos), as fotos que você envia, a lista de presentes e a sua chave Pix ou link de pagamento.",
      "Do pagamento da publicação: o seu WhatsApp, o código do pedido e o histórico de cobranças da sua conta.",
      "Se você conectar o Mercado Pago, guardamos os tokens de acesso da sua conta criptografados (AES-256-GCM) — eles servem só para gerar o pagamento do presente na sua conta e podem ser apagados a qualquer momento pelo botão de desconectar.",
    ],
  },
  {
    titulo: "3. O que guardamos do convidado",
    paragrafos: [
      "Na confirmação de presença: nome, telefone, quantidade e nomes dos acompanhantes e a mensagem que ele escrever.",
      "No presente: nome, recado, valor, método (Pix ou cartão), situação do pagamento e o identificador do pagamento no meio de pagamento. Dados do cartão não passam pela Azuos: eles são digitados direto no ambiente do Mercado Pago.",
      "Esses dados do convidado aparecem para o anfitrião da festa, no painel dele. É para isso que eles existem.",
    ],
  },
  {
    titulo: "4. Para que usamos",
    paragrafos: [
      "Para mostrar o convite, registrar as confirmações, gerar o pagamento do presente na conta do anfitrião, cobrar a publicação da festa e falar com você sobre a sua conta e os seus pedidos.",
      "Não vendemos dado nenhum e não usamos o que está aqui para anunciar outra coisa para você.",
    ],
  },
  {
    titulo: "5. Com quem compartilhamos",
    paragrafos: [
      "Com os serviços necessários para a plataforma funcionar: Vercel (hospedagem do site e armazenamento das fotos), MongoDB Atlas (banco de dados), Mercado Pago (pagamento do presente e da publicação) e Google (apenas quando você escolhe entrar com o Google).",
      "Cada um desses serviços recebe só o que precisa para fazer a parte dele. Fora disso, dado de anfitrião ou de convidado não sai daqui — exceto por ordem judicial ou obrigação legal.",
    ],
  },
  {
    titulo: "6. Cookies e o que fica no seu navegador",
    paragrafos: [
      "Usamos o cookie de sessão do login, sem o qual não há como manter você conectado no painel. A preferência de tema claro ou escuro fica no armazenamento local do seu navegador.",
      "Não usamos cookie de publicidade nem rastreador de terceiros na plataforma.",
    ],
  },
  {
    titulo: "7. Quanto tempo guardamos",
    paragrafos: [
      "Os dados da conta e das festas ficam enquanto a sua conta existir: depois que o convite sai do ar, você continua podendo ver no painel quem confirmou presença e quem presenteou.",
      "O histórico de cobrança da publicação é guardado pelo prazo que a lei fiscal exige, mesmo depois de a festa sair do ar.",
    ],
  },
  {
    titulo: "8. Os seus direitos",
    paragrafos: [
      "Pela LGPD você pode pedir acesso aos seus dados, correção do que estiver errado, portabilidade e exclusão. O convidado também pode pedir a exclusão do que mandou numa confirmação de presença.",
      "O pedido é feito pelo nosso WhatsApp ou pelo e-mail de contato e respondido no prazo da lei. Apagar a conta apaga as festas, as fotos e a lista de presentes; o que a lei fiscal obriga a manter fica só no registro de cobrança.",
    ],
  },
  {
    titulo: "9. Segurança",
    paragrafos: [
      "O site roda sobre HTTPS, as senhas são guardadas como hash e os tokens do Mercado Pago ficam criptografados no banco. O acesso ao painel exige login e cada página confere no servidor se a festa é sua.",
      "Nenhum sistema é infalível. Se acontecer um incidente que possa afetar você, avisamos você e a autoridade competente.",
    ],
  },
  {
    titulo: "10. Mudanças nesta política",
    paragrafos: [
      "Quando esta política mudar, a data de revisão no alto da página muda também. Mudança relevante é avisada para quem tem conta.",
    ],
  },
];

export default function PaginaPrivacidade() {
  return (
    <FolhaLegal
      titulo="Política de privacidade"
      resumo="Que dados guardamos do anfitrião e dos convidados, para que servem, com quem são compartilhados e como pedir a exclusão."
      atualizado="dezembro de 2026"
      clausulas={CLAUSULAS}
    />
  );
}

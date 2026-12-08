// Termos de uso — RASCUNHO para revisão jurídica.
//
// O texto descreve o que o produto faz hoje: criar é grátis, publicar é pago
// por festa e o presente vai direto para a conta do anfitrião. Nenhum número
// aqui é inventado: o prazo do convite no ar vem do ajuste do admin
// (ConfigGeral.diasAposEvento) e os preços moram em /admin/planos.
import type { Metadata } from "next";
import FolhaLegal, { type Clausula } from "@/components/plataforma/FolhaLegal";
import { lerConfigGeral } from "@/lib/configGeral";
import { metadataPlataforma } from "../metadataPlataforma";

export const metadata: Metadata = metadataPlataforma(
  "Termos de uso — Azuos Convida",
  "Como funciona o Azuos Convida: o que a plataforma faz, o que é do anfitrião e como é o pagamento da publicação e dos presentes."
);

export const dynamic = "force-dynamic";

export default async function PaginaTermos() {
  const config = await lerConfigGeral();

  const clausulas: Clausula[] = [
    {
      titulo: "1. Quem oferece o serviço",
      paragrafos: [
        "O Azuos Convida é um produto da Azuos Dev. A plataforma monta o convite digital da sua festa, publica esse convite num endereço próprio e mostra a lista de presentes para quem receber o link.",
        "Ao criar uma conta e usar a plataforma, você concorda com estes termos. Se não concordar, não publique o convite.",
      ],
    },
    {
      titulo: "2. A sua conta",
      paragrafos: [
        "A conta é pessoal: os dados do cadastro precisam ser verdadeiros e a senha é de sua responsabilidade. Quem entra com a sua senha age como você.",
        "Para publicar uma festa você precisa ser maior de 18 anos ou estar autorizado por quem é responsável por você.",
      ],
    },
    {
      titulo: "3. O que a Azuos faz — e o que não faz",
      paragrafos: [
        "A Azuos hospeda o convite, guarda as suas fotos e textos, mostra a lista de presentes e registra as confirmações de presença.",
        "A Azuos não recebe o dinheiro dos presentes. O convidado paga por Pix na sua chave ou por cartão na sua conta Mercado Pago, e o valor entra direto para você. Isso significa que cobrança, estorno, contestação e comprovante de presente são tratados entre você, o convidado e o seu meio de pagamento.",
        "A plataforma também não confere se o presente foi entregue, nem garante que algum convidado vá presentear.",
      ],
    },
    {
      titulo: "4. Publicar é pago por festa",
      paragrafos: [
        "Criar a conta, montar o convite, trocar fotos, mexer na lista de presentes e mostrar a prévia é grátis. O pagamento existe para publicar o link da festa.",
        "O preço aparece na tela de publicação antes de você confirmar, e é sempre o valor do plano daquele tipo de festa no momento do pedido. Enquanto a Azuos não tiver definido o preço de um plano, a festa daquele tipo não pode ser publicada — a tela diz isso em vez de mostrar um valor.",
        `Depois de confirmado o pagamento, o convite entra no ar e fica disponível até ${config.diasAposEvento} dias depois da data da festa. Terminado esse prazo, o link sai do ar e os seus registros de presentes e confirmações continuam no painel.`,
        "O pagamento é por festa publicada, sem mensalidade e sem renovação automática.",
      ],
    },
    {
      titulo: "5. Cancelamento e devolução",
      paragrafos: [
        "Enquanto o pedido de publicação está aberto e ainda não foi pago, você pode cancelar pelo painel e voltar a editar o convite.",
        "Pedido de devolução depois de o convite estar no ar é tratado caso a caso no nosso WhatsApp. A regra definitiva de reembolso entra neste documento na revisão jurídica.",
      ],
    },
    {
      titulo: "6. O conteúdo é seu, a responsabilidade também",
      paragrafos: [
        "Fotos, nomes, textos e valores que você coloca no convite continuam seus. Você nos autoriza a exibir esse conteúdo no convite publicado, que é uma página pública: quem tiver o link consegue abrir.",
        "Não publique conteúdo ilegal, ofensivo, de terceiros sem autorização, nem use a lista de presentes para arrecadar dinheiro para algo que não seja a sua festa.",
        "A Azuos pode tirar do ar uma festa que descumpra este item ou que seja usada para fraude, avisando o anfitrião.",
      ],
    },
    {
      titulo: "7. Funcionamento do serviço",
      paragrafos: [
        "A plataforma depende de serviços de terceiros (hospedagem, banco de dados e meio de pagamento) e pode ficar indisponível por manutenção ou falha fora do nosso alcance. A gente trabalha para que isso seja curto e raro, mas não promete funcionamento sem interrupção.",
        "A Azuos não responde por prejuízo indireto causado por indisponibilidade, por erro de digitação no convite ou por chave Pix cadastrada errada pelo anfitrião.",
      ],
    },
    {
      titulo: "8. Mudanças nestes termos",
      paragrafos: [
        "Quando estes termos mudarem, a data de revisão no alto desta página muda também. Mudança que afete o que você já pagou não vale para a festa já publicada.",
      ],
    },
    {
      titulo: "9. Lei aplicável",
      paragrafos: [
        "Estes termos seguem a lei brasileira. O foro e as demais cláusulas finais serão definidos na revisão jurídica deste rascunho.",
      ],
    },
  ];

  return (
    <FolhaLegal
      titulo="Termos de uso"
      resumo="O que a plataforma faz, o que é responsabilidade do anfitrião e como funciona o pagamento da publicação e dos presentes."
      atualizado="dezembro de 2026"
      clausulas={clausulas}
    />
  );
}

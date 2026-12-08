// O lado servidor do cartão: qual provedor atende o evento.
//
// lib/cartao.ts é o contrato e é lido também pelas telas do painel, então não
// pode importar banco nem rede. Este arquivo pode: é aqui que vive o modo
// "mercadopago", que precisa do token do anfitrião (lib/contaMercadoPago.ts) e
// da API do Mercado Pago (lib/mercadopago.ts).
//
// Quem chama é /api/presentear, e só.
import {
  provedorLink,
  type ConfigCartao,
  type DestinoCartao,
  type PedidoCartao,
  type ProvedorCartao,
} from "./cartao";
import { conexaoDoUsuario, tokenDoAnfitriao } from "./contaMercadoPago";
import { ErroHttp } from "./erro";
import { criarPreferencia } from "./mercadopago";

/**
 * Checkout Pro na conta Mercado Pago do anfitrião.
 *
 * O valor vai fechado na cobrança (nada de valor aberto) e a mesma tela aceita
 * cartão de crédito e Pix. A confirmação não vem daqui: chega depois pelo
 * webhook, em /api/mp/webhook.
 */
export const provedorMercadoPago: ProvedorCartao = {
  modo: "mercadopago",

  configurado(config) {
    // Diferente do link, não basta o anfitrião escolher o modo: a conta dele
    // precisa estar conectada, senão não existe para onde cobrar.
    return Boolean(config.contaConectada);
  },

  async urlDePagamento(config: ConfigCartao, pedido: PedidoCartao): Promise<DestinoCartao> {
    if (!this.configurado(config))
      throw new ErroHttp(400, "A conta Mercado Pago deste convite não está conectada.");

    const [token, conexao] = await Promise.all([
      tokenDoAnfitriao(pedido.anfitriaoId),
      conexaoDoUsuario(pedido.anfitriaoId),
    ]);

    const preferencia = await criarPreferencia(token, {
      pagamentoId: pedido.pagamentoId,
      titulo: pedido.presenteNome,
      valor: pedido.valor,
      convidadoNome: pedido.convidadoNome,
      urlRetorno: pedido.urlRetorno,
      taxaPlataforma: pedido.taxaPlataforma,
      producao: conexao.producao,
    });

    return { url: preferencia.url, valorAberto: false, referencia: preferencia.id };
  },
};

/** Provedor que atende a configuração do evento, ou null quando não há cartão. */
export function provedorDoEvento(config: ConfigCartao): ProvedorCartao | null {
  if (config.modo === "link") return provedorLink;
  if (config.modo === "mercadopago") return provedorMercadoPago;
  return null;
}

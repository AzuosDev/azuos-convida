// Cartão de crédito, atrás de uma interface.
//
// Nesta fase o Azuos Convida não é gateway de ninguém: o Pix vai direto para a
// chave do anfitrião e o cartão, quando existe, é um LINK de pagamento que o
// próprio anfitrião criou (Mercado Pago, InfinitePay, PagBank...). A Azuos só
// manda o convidado para lá e registra a intenção.
//
// Na Fase 3 entra o provedor "mercadopago": OAuth por anfitrião + Checkout Pro,
// que devolve uma URL gerada na hora em vez de um link fixo. Quem chama não
// muda — continua pedindo `urlDePagamento()` ao provedor do evento.
import { ErroHttp } from "./erro";

/** Como o anfitrião aceita cartão. Mora aqui (e não no model) para as telas
 *  do painel usarem sem arrastar o Mongoose para o navegador. */
export const MODOS_CARTAO = ["nenhum", "link", "mercadopago"] as const;
export type ModoCartao = (typeof MODOS_CARTAO)[number];

export type ConfigCartao = {
  modo: ModoCartao;
  link: string;
  repassarTaxa: boolean;
  taxaPercentual: number;
};

export type PedidoCartao = {
  /** Id do registro de pagamento, para o retorno cair na página certa */
  pagamentoId: string;
  txid: string;
  valor: number;
  presenteNome: string;
  convidadoNome: string;
  /** Para onde o convidado volta depois de pagar */
  urlRetorno: string;
};

export type DestinoCartao = {
  /** Para onde mandar o convidado */
  url: string;
  /**
   * true quando o link é de valor aberto: o convidado precisa digitar o valor
   * na tela do provedor, então a nossa tela mostra quanto ele deve digitar.
   */
  valorAberto: boolean;
};

export type ProvedorCartao = {
  readonly modo: ModoCartao;
  /** O provedor está pronto para receber (configurado pelo anfitrião)? */
  configurado(config: ConfigCartao): boolean;
  urlDePagamento(config: ConfigCartao, pedido: PedidoCartao): Promise<DestinoCartao>;
};

/** Link de pagamento do próprio anfitrião: é só abrir. */
export const provedorLink: ProvedorCartao = {
  modo: "link",

  configurado(config) {
    return /^https:\/\//i.test(String(config.link ?? ""));
  },

  async urlDePagamento(config) {
    if (!this.configurado(config))
      throw new ErroHttp(400, "O link de cartão deste evento não está configurado.");
    // O link é fixo e normalmente de valor aberto: quem digita o valor é o
    // convidado, na tela do provedor. Por isso a nossa tela repete o valor.
    return { url: String(config.link), valorAberto: true };
  },
};

/** Ponto de integração da Fase 3 (OAuth + Checkout Pro na conta do anfitrião). */
export const provedorMercadoPago: ProvedorCartao = {
  modo: "mercadopago",

  configurado() {
    return false;
  },

  async urlDePagamento() {
    throw new ErroHttp(
      501,
      "O pagamento por cartão pela Azuos ainda não está disponível. Use o Pix."
    );
  },
};

/** Provedor que atende a configuração do evento, ou null quando não há cartão. */
export function provedorDoEvento(config: ConfigCartao): ProvedorCartao | null {
  if (config.modo === "link") return provedorLink;
  if (config.modo === "mercadopago") return provedorMercadoPago;
  return null;
}

/** O evento aceita cartão agora? (modo escolhido E provedor configurado) */
export function cartaoAtivo(config: ConfigCartao) {
  const provedor = provedorDoEvento(config);
  return Boolean(provedor?.configurado(config));
}

/** Valor do presente no cartão: soma a taxa quando o anfitrião repassa. */
export function valorNoCartao(valor: number, config: ConfigCartao) {
  if (!config.repassarTaxa || !config.taxaPercentual) return valor;
  return Math.round(valor * (1 + config.taxaPercentual / 100) * 100) / 100;
}

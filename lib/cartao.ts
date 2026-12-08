// Cartão de crédito, atrás de uma interface.
//
// O Azuos Convida não é gateway de ninguém: o dinheiro do presente nunca passa
// pela conta da Azuos. O anfitrião escolhe no painel por onde recebe:
//
//   nenhum      — só Pix, na chave dele (ver lib/recebimento.ts)
//   link        — um LINK de pagamento que ele mesmo criou (Mercado Pago,
//                 InfinitePay, PagBank...). A Azuos manda o convidado para lá
//                 e registra a intenção; quem confirma é o anfitrião.
//   mercadopago — Checkout Pro na conta Mercado Pago DELE, conectada por OAuth.
//                 A URL é gerada na hora, aceita Pix e cartão, e o webhook
//                 confirma o presente sozinho. A Azuos só pode reter a
//                 comissão do plano (marketplace_fee), que hoje é zero.
//
// Quem chama não muda entre os modos: pede `urlDePagamento()` ao provedor do
// evento (`provedorDoEvento`, em lib/provedorCartao.ts) e manda o convidado
// para o endereço devolvido.
//
// Este arquivo é o CONTRATO, e é lido também pelas telas do painel: nada de
// banco nem de rede aqui dentro, senão o mongoose vai para o navegador. O
// provedor que precisa dos dois mora em lib/provedorCartao.ts.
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
  /**
   * Só no modo "mercadopago": a conta do anfitrião está conectada agora?
   *
   * Não é um campo do evento — é um fato da CONTA dele, que vive no Usuario.
   * Quem preenche é quem tem banco à mão (`configRecebimentoDoEvento`, em
   * lib/pagamentos.ts); quem lê o evento cru recebe `false`. Fica dentro da
   * configuração para `configurado()` continuar sendo uma função síncrona.
   */
  contaConectada: boolean;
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
  /** Dono do evento: no modo "mercadopago" é a conta que recebe */
  anfitriaoId: string;
  /** Comissão da Azuos em reais, retida no checkout. 0 = sem comissão. */
  taxaPlataforma: number;
};

export type DestinoCartao = {
  /** Para onde mandar o convidado */
  url: string;
  /**
   * true quando o link é de valor aberto: o convidado precisa digitar o valor
   * na tela do provedor, então a nossa tela mostra quanto ele deve digitar.
   */
  valorAberto: boolean;
  /** Id da cobrança no provedor, quando ele gera uma (preferência do MP) */
  referencia: string;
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
    return { url: String(config.link), valorAberto: true, referencia: "" };
  },
};

/**
 * O evento aceita cartão agora? Modo escolhido E pronto para receber.
 *
 * Não pede nada ao provedor do Mercado Pago de propósito: a resposta dele é
 * `contaConectada`, um fato que já vem resolvido na configuração. Assim esta
 * pergunta — feita em toda abertura de convite e em toda publicação — continua
 * sendo síncrona e sem banco.
 */
export function cartaoAtivo(config: ConfigCartao) {
  if (config.modo === "link") return provedorLink.configurado(config);
  if (config.modo === "mercadopago") return Boolean(config.contaConectada);
  return false;
}

/** Valor do presente no cartão: soma a taxa quando o anfitrião repassa. */
export function valorNoCartao(valor: number, config: ConfigCartao) {
  if (!config.repassarTaxa || !config.taxaPercentual) return valor;
  return Math.round(valor * (1 + config.taxaPercentual / 100) * 100) / 100;
}

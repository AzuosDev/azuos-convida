// Configuração de recebimento do evento: o Pix do anfitrião e o cartão.
//
// Módulo sem banco de dados de propósito: a validação do evento e as telas do
// painel leem daqui sem arrastar o Mongoose. O que toca o banco (cotas,
// registro do presente, aba Recebidos) fica em lib/pagamentos.ts.
import { cartaoAtivo, MODOS_CARTAO, type ConfigCartao, type ModoCartao } from "./cartao";
import { ehTipoChavePix, normalizarChavePix, type TipoChavePix } from "./chavePix";
import { ErroHttp } from "./erro";

/** Valor máximo de um presente, para não aceitar valor livre absurdo. */
export const VALOR_MAXIMO = 50000;

/** Marcador do presente de valor livre no corpo das requisições. */
export const LIVRE = "__livre__";

export type ConfigPix = {
  chave: string;
  tipoChave: TipoChavePix;
  nomeRecebedor: string;
  cidade: string;
};

export type ConfigRecebimento = { pix: ConfigPix; cartao: ConfigCartao };

// ---------------------------------------------------------------------------
// Configuração do recebimento (aba Recebimento do painel)
// ---------------------------------------------------------------------------

const texto = (valor: unknown, maximo: number) => String(valor ?? "").trim().slice(0, maximo);

function objeto(valor: unknown): Record<string, unknown> {
  return valor && typeof valor === "object" ? (valor as Record<string, unknown>) : {};
}

/** Lê a configuração do documento do evento, sempre completa. */
export function configRecebimento(doc: Record<string, any>): ConfigRecebimento {
  const pix = objeto(doc?.pix);
  const cartao = objeto(doc?.cartao);
  return {
    pix: {
      chave: String(pix.chave ?? "").trim(),
      tipoChave: ehTipoChavePix(pix.tipoChave) ? pix.tipoChave : "aleatoria",
      nomeRecebedor: String(pix.nomeRecebedor ?? "").trim(),
      cidade: String(pix.cidade ?? "").trim(),
    },
    cartao: {
      modo: (MODOS_CARTAO as readonly string[]).includes(String(cartao.modo))
        ? (cartao.modo as ModoCartao)
        : "nenhum",
      link: String(cartao.link ?? "").trim(),
      repassarTaxa: Boolean(cartao.repassarTaxa),
      taxaPercentual: Number(cartao.taxaPercentual ?? 0),
    },
  };
}

/** O Pix deste evento está pronto para receber? */
export function pixAtivo(config: ConfigRecebimento) {
  return Boolean(config.pix.chave && config.pix.nomeRecebedor && config.pix.cidade);
}

/** Valida e normaliza o que o painel mandou na aba Recebimento. */
export function normalizarRecebimento(corpo: unknown): ConfigRecebimento {
  const bruto = objeto(corpo);
  const pixBruto = objeto(bruto.pix);
  const cartaoBruto = objeto(bruto.cartao);

  const tipoChave: TipoChavePix = ehTipoChavePix(pixBruto.tipoChave)
    ? pixBruto.tipoChave
    : "aleatoria";
  const chaveBruta = texto(pixBruto.chave, 90);
  // Chave em branco é permitida: o anfitrião pode estar só salvando o cartão.
  const chave = chaveBruta ? normalizarChavePix(tipoChave, chaveBruta) : "";

  const nomeRecebedor = texto(pixBruto.nomeRecebedor, 60);
  const cidade = texto(pixBruto.cidade, 40);

  if (chave && !nomeRecebedor)
    throw new ErroHttp(400, "Informe o nome de quem recebe o Pix (é o que o convidado vê).");
  if (chave && !cidade) throw new ErroHttp(400, "Informe a cidade de quem recebe o Pix.");

  const modo: ModoCartao = (MODOS_CARTAO as readonly string[]).includes(String(cartaoBruto.modo))
    ? (cartaoBruto.modo as ModoCartao)
    : "nenhum";
  const link = texto(cartaoBruto.link, 500);

  if (modo === "link") {
    if (!link) throw new ErroHttp(400, "Cole o link de pagamento do cartão.");
    if (!/^https:\/\//i.test(link))
      throw new ErroHttp(400, "O link de cartão deve começar com https://");
  }

  const taxa = Math.min(30, Math.max(0, Math.round(Number(cartaoBruto.taxaPercentual) || 0)));
  const repassarTaxa = Boolean(cartaoBruto.repassarTaxa);
  if (repassarTaxa && taxa <= 0)
    throw new ErroHttp(400, "Informe a taxa do cartão (%) para repassar ao convidado.");

  return {
    pix: { chave, tipoChave, nomeRecebedor, cidade },
    cartao: { modo, link: modo === "link" ? link : "", repassarTaxa, taxaPercentual: taxa },
  };
}

/** O que falta para o evento conseguir receber presentes. */
export function recebimentoPendente(doc: Record<string, any>) {
  const config = configRecebimento(doc);
  if (pixAtivo(config) || cartaoAtivo(config.cartao)) return "";
  return "uma forma de receber os presentes (Pix ou cartão)";
}

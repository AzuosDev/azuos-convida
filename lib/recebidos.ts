// Formatos da aba Recebidos, para a tela do anfitrião.
//
// Sem Mongoose de propósito: este módulo é importado por componente de
// navegador. O model entra só como tipo (import type), que o TypeScript apaga
// na compilação. O que toca o banco fica em lib/pagamentos.ts.
import { dataCurta } from "./formato";
import type { MetodoPagamento, OrigemPagamento, StatusPagamento } from "@/models/Pagamento";

export const ROTULO_METODO: Record<MetodoPagamento, string> = {
  pix: "Pix",
  cartao: "Cartão",
};

export const ROTULO_STATUS_PAGAMENTO: Record<StatusPagamento, string> = {
  pendente: "Aguardando pagamento",
  informado: "Informado",
  confirmado: "Confirmado",
  cancelado: "Cancelado",
};

/** Por onde o dinheiro passou — e, portanto, quem confirma o presente. */
export const ROTULO_ORIGEM: Record<OrigemPagamento, string> = {
  direto: "Direto na sua conta",
  mercadopago: "Mercado Pago",
};

// ---------------------------------------------------------------------------
// Aba Recebidos do painel
// ---------------------------------------------------------------------------

export type PagamentoPainel = {
  id: string;
  convidadoNome: string;
  recado: string;
  presenteNome: string;
  valor: number;
  metodo: MetodoPagamento;
  status: StatusPagamento;
  origem: OrigemPagamento;
  txid: string;
  /** "22/10/2026" */
  quando: string;
};

export function pagamentoPainel(doc: Record<string, any>): PagamentoPainel {
  return {
    id: String(doc._id),
    convidadoNome: String(doc.convidadoNome ?? ""),
    recado: String(doc.recado ?? ""),
    presenteNome: String(doc.presenteNome ?? "") || "Presente com valor livre",
    valor: Number(doc.valor ?? 0),
    metodo: (doc.metodo === "cartao" ? "cartao" : "pix") as MetodoPagamento,
    status: String(doc.status ?? "informado") as StatusPagamento,
    origem: (doc.origem === "mercadopago" ? "mercadopago" : "direto") as OrigemPagamento,
    txid: String(doc.txid ?? ""),
    quando: doc.createdAt ? dataCurta(new Date(doc.createdAt)) : "",
  };
}

export type TotaisRecebidos = {
  /** Cobranças abertas no Mercado Pago, ainda sem dinheiro */
  pendenteQtd: number;
  pendenteValor: number;
  informadoQtd: number;
  informadoValor: number;
  confirmadoQtd: number;
  confirmadoValor: number;
};

export function totaisRecebidos(lista: PagamentoPainel[]): TotaisRecebidos {
  const somar = (status: StatusPagamento) => {
    const filtrados = lista.filter((p) => p.status === status);
    return {
      qtd: filtrados.length,
      valor: Math.round(filtrados.reduce((t, p) => t + p.valor, 0) * 100) / 100,
    };
  };
  const pendente = somar("pendente");
  const informado = somar("informado");
  const confirmado = somar("confirmado");
  return {
    pendenteQtd: pendente.qtd,
    pendenteValor: pendente.valor,
    informadoQtd: informado.qtd,
    informadoValor: informado.valor,
    confirmadoQtd: confirmado.qtd,
    confirmadoValor: confirmado.valor,
  };
}

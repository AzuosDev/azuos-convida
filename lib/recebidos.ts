// Formatos da aba Recebidos, para a tela do anfitrião.
//
// Sem Mongoose de propósito: este módulo é importado por componente de
// navegador. O model entra só como tipo (import type), que o TypeScript apaga
// na compilação. O que toca o banco fica em lib/pagamentos.ts.
import { dataCurta } from "./formato";
import type { MetodoPagamento, StatusPagamento } from "@/models/Pagamento";

export const ROTULO_METODO: Record<MetodoPagamento, string> = {
  pix: "Pix",
  cartao: "Cartão",
};

export const ROTULO_STATUS_PAGAMENTO: Record<StatusPagamento, string> = {
  informado: "Informado",
  confirmado: "Confirmado",
  cancelado: "Cancelado",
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
    txid: String(doc.txid ?? ""),
    quando: doc.createdAt ? dataCurta(new Date(doc.createdAt)) : "",
  };
}

export type TotaisRecebidos = {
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
  const informado = somar("informado");
  const confirmado = somar("confirmado");
  return {
    informadoQtd: informado.qtd,
    informadoValor: informado.valor,
    confirmadoQtd: confirmado.qtd,
    confirmadoValor: confirmado.valor,
  };
}

import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

/** Como o convidado pagou o presente. */
export const METODOS_PAGAMENTO = ["pix", "cartao"] as const;
export type MetodoPagamento = (typeof METODOS_PAGAMENTO)[number];

/**
 * Situação do presente.
 *   informado  — o convidado disse que pagou; a Azuos não tem como saber
 *   confirmado — o anfitrião viu o dinheiro no extrato e confirmou
 *   cancelado  — não entrou (ou o convidado desistiu); devolve a cota
 */
export const STATUS_PAGAMENTO = ["informado", "confirmado", "cancelado"] as const;
export type StatusPagamento = (typeof STATUS_PAGAMENTO)[number];

/**
 * Um presente dado por um convidado.
 *
 * Nesta fase não existe gateway: o dinheiro vai direto do convidado para o Pix
 * do anfitrião (ou para o link de cartão dele). O registro aqui é a INTENÇÃO
 * declarada pelo convidado — quem diz que o dinheiro entrou é o anfitrião,
 * conferindo o extrato pelo valor, pelo nome e pelo `txid`.
 *
 * O registro nasce junto com o QR code, porque o `txid` do Pix é o id curto
 * deste documento: é ele que liga a linha do extrato ao convidado e ao recado.
 */
const PagamentoSchema = new Schema(
  {
    eventoId: { type: Schema.Types.ObjectId, ref: "Evento", required: true, index: true },
    /** null = presente de valor livre (o convidado escolheu o valor) */
    presenteId: { type: Schema.Types.ObjectId, ref: "Presente", default: null, index: true },
    /** Nome do presente congelado no momento do pedido */
    presenteNome: { type: String, trim: true, default: "" },

    convidadoNome: { type: String, trim: true, required: true },
    recado: { type: String, trim: true, default: "" },

    /** Valor que o convidado vê e paga, em reais (já com acréscimo e taxa) */
    valor: { type: Number, required: true, min: 1 },
    metodo: { type: String, enum: METODOS_PAGAMENTO, required: true },
    status: { type: String, enum: STATUS_PAGAMENTO, default: "informado", index: true },

    /** Identificador que aparece no extrato do anfitrião (ex: PX7A3F91C2D4) */
    txid: { type: String, trim: true, uppercase: true, required: true, unique: true },

    confirmadoEm: { type: Date, default: null },
    canceladoEm: { type: Date, default: null },
  },
  { timestamps: true, collection: "pagamentos" }
);

PagamentoSchema.index({ eventoId: 1, createdAt: -1 });
// Cotas reservadas: conta por presente só o que não foi cancelado.
PagamentoSchema.index({ presenteId: 1, status: 1 });

export type PagamentoDoc = InferSchemaType<typeof PagamentoSchema> & { _id: string };

export const Pagamento: Model<PagamentoDoc> =
  (models.Pagamento as Model<PagamentoDoc>) || model<PagamentoDoc>("Pagamento", PagamentoSchema);

export default Pagamento;

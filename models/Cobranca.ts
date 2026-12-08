import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { CHAVES_PLANO } from "./ConfigPlano";

/** Formas de pagamento aceitas na confirmação manual. */
export const FORMAS_PAGAMENTO = ["pix", "cartao", "dinheiro", "transferencia", "cortesia", "gratuito"] as const;
export type FormaPagamento = (typeof FORMAS_PAGAMENTO)[number];

export const STATUS_COBRANCA = ["aguardando", "pago", "cancelada"] as const;
export type StatusCobranca = (typeof STATUS_COBRANCA)[number];

/**
 * Uma cobrança por pedido de publicação. É o histórico financeiro da Azuos:
 * a tela /admin/financeiro soma daqui, e nada é apagado — pedido recusado
 * virou `cancelada`, não desapareceu.
 */
const CobrancaSchema = new Schema(
  {
    eventoId: { type: Schema.Types.ObjectId, ref: "Evento", required: true, index: true },
    usuarioId: { type: Schema.Types.ObjectId, ref: "Usuario", required: true, index: true },

    /** Código curto que o anfitrião informa no WhatsApp (ex: AZ-4F7K) */
    codigoPedido: { type: String, trim: true, uppercase: true, required: true, index: true },

    /** Plano cobrado e preço congelado no momento do pedido */
    plano: { type: String, enum: CHAVES_PLANO, required: true },
    planoNome: { type: String, trim: true, default: "" },
    valor: { type: Number, required: true, min: 0 },

    status: { type: String, enum: STATUS_COBRANCA, default: "aguardando", index: true },
    forma: { type: String, enum: FORMAS_PAGAMENTO, default: null },

    /** Quem é o provedor da cobrança: "manual" hoje, "mercadopago" depois */
    provedor: { type: String, trim: true, default: "manual" },

    solicitadoEm: { type: Date, default: () => new Date(), index: true },
    confirmadoEm: { type: Date, default: null },
    canceladoEm: { type: Date, default: null },

    /** Admin que confirmou ou recusou */
    confirmadoPor: { type: String, trim: true, default: "" },
    observacao: { type: String, trim: true, default: "" },
  },
  { timestamps: true, collection: "cobrancas" }
);

CobrancaSchema.index({ status: 1, solicitadoEm: -1 });

export type CobrancaDoc = InferSchemaType<typeof CobrancaSchema> & { _id: string };

export const Cobranca: Model<CobrancaDoc> =
  (models.Cobranca as Model<CobrancaDoc>) || model<CobrancaDoc>("Cobranca", CobrancaSchema);

export default Cobranca;

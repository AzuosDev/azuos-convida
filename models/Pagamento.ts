import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

/** Como o convidado pagou o presente. */
export const METODOS_PAGAMENTO = ["pix", "cartao"] as const;
export type MetodoPagamento = (typeof METODOS_PAGAMENTO)[number];

/**
 * Situação do presente.
 *   pendente   — cobrança aberta no Mercado Pago, esperando o pagamento cair
 *   informado  — o convidado disse que pagou; a Azuos não tem como saber
 *   confirmado — o dinheiro entrou (webhook do MP, ou o anfitrião conferiu)
 *   cancelado  — não entrou (ou o convidado desistiu); devolve a cota
 */
export const STATUS_PAGAMENTO = ["pendente", "informado", "confirmado", "cancelado"] as const;
export type StatusPagamento = (typeof STATUS_PAGAMENTO)[number];

/**
 * Por onde o dinheiro passou — e, por consequência, quem diz que ele entrou.
 *   direto      — Pix na chave do anfitrião ou link de cartão dele. Ninguém
 *                 além do anfitrião vê o extrato: ele confirma na mão.
 *   mercadopago — Checkout Pro na conta dele. O webhook confirma sozinho.
 */
export const ORIGENS_PAGAMENTO = ["direto", "mercadopago"] as const;
export type OrigemPagamento = (typeof ORIGENS_PAGAMENTO)[number];

/**
 * Um presente dado por um convidado.
 *
 * A Azuos nunca fica com o dinheiro do presente: ele vai do convidado para o
 * anfitrião, de um de dois jeitos (ver `origem` e lib/cartao.ts).
 *
 *   origem "direto"      — Pix na chave do anfitrião ou link de cartão dele.
 *                          O registro é a INTENÇÃO declarada pelo convidado e
 *                          quem confirma é o anfitrião, conferindo o extrato
 *                          pelo valor, pelo nome e pelo `txid`.
 *   origem "mercadopago" — Checkout Pro na conta Mercado Pago do anfitrião. O
 *                          registro nasce "pendente" e o webhook o confirma
 *                          sozinho (ver app/api/mp/webhook/route.ts).
 *
 * O registro nasce junto com o QR code (ou com a cobrança), porque o `txid` do
 * Pix é o id curto deste documento: é ele que liga a linha do extrato ao
 * convidado e ao recado.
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
    origem: { type: String, enum: ORIGENS_PAGAMENTO, default: "direto", index: true },

    /** Comissão da Azuos retida no checkout (marketplace_fee), em reais */
    taxaPlataforma: { type: Number, default: 0, min: 0 },
    /** O que chega para o anfitrião: valor menos comissão e taxas do gateway */
    valorLiquido: { type: Number, default: 0, min: 0 },

    // ------------------------- Mercado Pago -------------------------
    /** Id do pagamento no Mercado Pago. Único: a mesma cobrança nunca entra
     *  duas vezes, o que é o que torna o webhook idempotente. */
    mpPaymentId: { type: String, trim: true, default: undefined, unique: true, sparse: true },
    /** Id da preferência (checkout) criada na conta do anfitrião */
    mpPreferenceId: { type: String, trim: true, default: "" },
    /** Status cru devolvido pelo MP, para suporte (approved, rejected...) */
    mpStatus: { type: String, trim: true, default: "" },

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

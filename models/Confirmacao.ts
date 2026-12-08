import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

/**
 * Uma resposta de confirmação de presença (RSVP) feita no próprio convite.
 *
 * Quem escreve aqui é o convidado, pela rota pública /api/rsvp — nunca o
 * navegador direto. O registro é a palavra do convidado: a Azuos não confere
 * nada, só organiza a lista para o anfitrião.
 *
 * `vai = false` também é guardado: saber quem não vem é metade da lista.
 */
const AcompanhantesSchema = new Schema(
  {
    /** Quantas pessoas vêm ALÉM de quem confirmou */
    quantidade: { type: Number, default: 0, min: 0, max: 20 },
    /** Nomes dos acompanhantes, quando o convidado quis escrever */
    nomes: { type: [String], default: [] },
  },
  { _id: false }
);

const ConfirmacaoSchema = new Schema(
  {
    eventoId: { type: Schema.Types.ObjectId, ref: "Evento", required: true, index: true },
    nome: { type: String, trim: true, required: true },
    /** Só números, com DDI (ver lib/telefone.ts) */
    telefone: { type: String, trim: true, default: "" },
    acompanhantes: { type: AcompanhantesSchema, default: () => ({}) },
    /** true = vem; false = não vai poder ir */
    vai: { type: Boolean, default: true, index: true },
    mensagem: { type: String, trim: true, default: "" },
  },
  { timestamps: true }
);

// A lista do painel é sempre "deste evento, do mais novo para o mais antigo".
ConfirmacaoSchema.index({ eventoId: 1, createdAt: -1 });

export type ConfirmacaoDoc = InferSchemaType<typeof ConfirmacaoSchema> & { _id: string };

export const Confirmacao: Model<ConfirmacaoDoc> =
  (models.Confirmacao as Model<ConfirmacaoDoc>) ||
  model<ConfirmacaoDoc>("Confirmacao", ConfirmacaoSchema);

export default Confirmacao;

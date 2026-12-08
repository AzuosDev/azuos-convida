import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const PresenteSchema = new Schema(
  {
    eventoId: { type: Schema.Types.ObjectId, ref: "Evento", required: true, index: true },
    nome: { type: String, required: true, trim: true },
    /** Valor em reais */
    valor: { type: Number, required: true, min: 1 },
    imagem: { type: String, trim: true, default: "" },
    ordem: { type: Number, default: 0 },
    ativo: { type: Boolean, default: true },
    /** Total de cotas do presente. null = ilimitado */
    cotas: { type: Number, default: null, min: 1 },
  },
  { timestamps: true }
);

PresenteSchema.index({ eventoId: 1, ordem: 1 });

export type PresenteDoc = InferSchemaType<typeof PresenteSchema> & { _id: string };

export const Presente: Model<PresenteDoc> =
  (models.Presente as Model<PresenteDoc>) || model<PresenteDoc>("Presente", PresenteSchema);

export default Presente;

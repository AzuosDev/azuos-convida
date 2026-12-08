import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { TIPOS_EVENTO } from "@/lib/tiposEvento";

/** Planos vendidos pela Azuos Convida. O preço é por evento, sem mensalidade. */
export const CHAVES_PLANO = ["gratis", "festa", "casamento"] as const;
export type ChavePlano = (typeof CHAVES_PLANO)[number];

const ConfigPlanoSchema = new Schema(
  {
    chave: { type: String, enum: CHAVES_PLANO, required: true, unique: true, index: true },
    nome: { type: String, trim: true, required: true },
    /** Preço por evento, em reais. 0 = grátis; null = ainda a definir. */
    preco: { type: Number, default: null, min: 0, max: 100000 },
    /** Frase curta que aparece no cartão do plano na landing. */
    resumo: { type: String, trim: true, default: "" },
    /** Tipos de evento atendidos por este plano. Vazio = todos. */
    tiposEvento: { type: [{ type: String, enum: TIPOS_EVENTO }], default: [] },

    // Limites. null = ilimitado.
    limites: {
      /** Festas publicadas ao mesmo tempo */
      eventosAtivos: { type: Number, default: null, min: 1 },
      /** Presentes na lista de cada festa */
      presentes: { type: Number, default: null, min: 1 },
      /** Temas de convite liberados */
      temas: { type: Number, default: null, min: 1 },
      /** Permite dividir o presente em cotas */
      cotas: { type: Boolean, default: true },
    },

    /** Comissão da plataforma por presente recebido (%) — vai no marketplace_fee. */
    taxaPercentual: { type: Number, default: 0, min: 0, max: 30 },

    ordem: { type: Number, default: 0 },
    /** Cartão destacado na landing */
    destaque: { type: Boolean, default: false },
    /** Plano fora do ar não aparece na landing */
    ativo: { type: Boolean, default: true },
  },
  { timestamps: true, collection: "configplanos" }
);

export type ConfigPlanoDoc = InferSchemaType<typeof ConfigPlanoSchema> & { _id: string };

export const ConfigPlano: Model<ConfigPlanoDoc> =
  (models.ConfigPlano as Model<ConfigPlanoDoc>) ||
  model<ConfigPlanoDoc>("ConfigPlano", ConfigPlanoSchema);

export default ConfigPlano;

import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

/**
 * Ajustes gerais da Azuos Convida — um único documento (chave "geral"),
 * editável em /admin/ajustes. É daqui que saem o WhatsApp do suporte, a chave
 * Pix que recebe as publicações e os prazos mostrados ao anfitrião.
 */
const ConfigGeralSchema = new Schema(
  {
    chave: { type: String, default: "geral", unique: true, index: true },

    /** WhatsApp da Azuos, só números com DDI (ex: 5588996406673) */
    whatsappAzuos: { type: String, trim: true, default: "" },

    /** Chave Pix que recebe o pagamento da publicação */
    chavePixAzuos: { type: String, trim: true, default: "" },
    /** Nome do recebedor no QR code (máx. 25 caracteres no BR Code) */
    nomeRecebedor: { type: String, trim: true, default: "Azuos Dev" },
    /** Cidade do recebedor no QR code (máx. 15 caracteres no BR Code) */
    cidade: { type: String, trim: true, default: "Fortaleza" },

    /** Prazo prometido ao anfitrião, em horas, para publicar após o pagamento */
    prazoPublicacaoHoras: { type: Number, default: 12, min: 1, max: 720 },
    /** Quantos dias o convite fica no ar depois da data do evento */
    diasAposEvento: { type: Number, default: 30, min: 1, max: 365 },
  },
  { timestamps: true, collection: "configgeral" }
);

export type ConfigGeralDoc = InferSchemaType<typeof ConfigGeralSchema> & { _id: string };

export const ConfigGeral: Model<ConfigGeralDoc> =
  (models.ConfigGeral as Model<ConfigGeralDoc>) ||
  model<ConfigGeralDoc>("ConfigGeral", ConfigGeralSchema);

export default ConfigGeral;

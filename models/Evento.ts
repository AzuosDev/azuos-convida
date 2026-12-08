import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { TIPOS_EVENTO } from "@/lib/tiposEvento";

const LocalSchema = new Schema(
  {
    nome: { type: String, trim: true, default: "" },
    mapa: { type: String, trim: true, default: "" },
  },
  { _id: false }
);

const GrupoFamiliaSchema = new Schema(
  {
    // Ex: "Pais da noiva" — opcional, só aparece se preenchido
    titulo: { type: String, trim: true, default: "" },
    nomes: { type: [String], default: [] },
  },
  { _id: false }
);

const EventoSchema = new Schema(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      index: true,
      lowercase: true,
      trim: true,
    },
    tipo: { type: String, enum: TIPOS_EVENTO, required: true },
    tema: { type: String, default: "classico-rosa", trim: true },
    anfitriaoId: { type: Schema.Types.ObjectId, ref: "Usuario", index: true },
    publicado: { type: Boolean, default: false, index: true },

    // Identidade do convite
    titulo: { type: String, trim: true, default: "" },
    /** Nomes exibidos no convite (ex: ["Talita", "Kel"]) */
    anfitrioes: { type: [String], default: [] },
    iniciais: { type: String, trim: true, default: "" },

    data: { type: Date },

    localPrincipal: { type: LocalSchema, default: () => ({}) },
    localSecundario: { type: LocalSchema, default: () => ({}) },

    // Confirmação de presença por WhatsApp (só números, com DDI 55)
    whatsappRsvp: { type: String, trim: true, default: "" },
    mensagemRsvp: { type: String, trim: true, default: "" },

    // Textos opcionais — a seção só aparece no convite se estiver preenchida
    versiculo: { type: String, trim: true, default: "" },
    versiculoRef: { type: String, trim: true, default: "" },
    bencao: { type: String, trim: true, default: "" },
    familia: {
      grupo1: { type: GrupoFamiliaSchema, default: () => ({}) },
      grupo2: { type: GrupoFamiliaSchema, default: () => ({}) },
    },

    fotos: {
      topo: { type: String, trim: true, default: "" },
      meio: { type: String, trim: true, default: "" },
      final: { type: String, trim: true, default: "" },
    },

    /** Acréscimo (%) repassado ao convidado para cobrir a taxa do Mercado Pago */
    acrescimoPercentual: { type: Number, default: 0, min: 0, max: 30 },

    valorLivre: {
      ativo: { type: Boolean, default: true },
      minimo: { type: Number, default: 30, min: 1 },
    },
  },
  { timestamps: true }
);

export type EventoDoc = InferSchemaType<typeof EventoSchema> & { _id: string };

export const Evento: Model<EventoDoc> =
  (models.Evento as Model<EventoDoc>) || model<EventoDoc>("Evento", EventoSchema);

export default Evento;

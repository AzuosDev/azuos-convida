import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { TIPOS_EVENTO } from "@/lib/tiposEvento";
import { CHAVES_PLANO } from "./ConfigPlano";
import { FORMAS_PAGAMENTO } from "./Cobranca";

/**
 * Situação da publicação. Criar e editar é grátis; publicar é pago por evento.
 *   rascunho             — o anfitrião monta o convite, link fora do ar
 *   aguardando_pagamento — pediu para publicar e tem um pedido aberto
 *   publicado            — pagamento confirmado, link no ar até `expiraEm`
 *   expirado             — passou do `expiraEm`; o admin pode estender
 */
export const STATUS_PUBLICACAO = [
  "rascunho",
  "aguardando_pagamento",
  "publicado",
  "expirado",
] as const;

export type StatusPublicacao = (typeof STATUS_PUBLICACAO)[number];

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
    /**
     * Espelho de `statusPublicacao`: vale true só quando o convite está no ar
     * (publicado, dentro da validade e não bloqueado). Quem manda é o status —
     * este campo existe para as listas e contagens continuarem simples.
     */
    publicado: { type: Boolean, default: false, index: true },

    // ------------------------- publicação paga -------------------------
    statusPublicacao: {
      type: String,
      enum: STATUS_PUBLICACAO,
      default: "rascunho",
      index: true,
    },
    /** Plano cobrado para publicar esta festa (definido pelo tipo de evento) */
    planoContratado: { type: String, enum: CHAVES_PLANO, default: null },
    /** Preço congelado no momento do pedido, em reais */
    valor: { type: Number, default: 0, min: 0 },
    /** Código curto do pedido, usado no Pix e no WhatsApp (ex: AZ-4F7K) */
    codigoPedido: { type: String, trim: true, uppercase: true, default: "", index: true },
    solicitadoEm: { type: Date, default: null },
    publicadoEm: { type: Date, default: null },
    /** Até quando o link fica no ar: data do evento + `diasAposEvento` */
    expiraEm: { type: Date, default: null, index: true },
    formaPagamento: { type: String, enum: FORMAS_PAGAMENTO, default: null },
    /** Anotação interna da Azuos sobre o pagamento (não aparece ao anfitrião) */
    observacaoAdmin: { type: String, trim: true, default: "" },
    /** Bloqueado pelo admin (ex: denúncia). Sai do ar mesmo publicado. */
    bloqueado: { type: Boolean, default: false, index: true },
    motivoBloqueio: { type: String, trim: true, default: "" },

    // Identidade do convite
    titulo: { type: String, trim: true, default: "" },
    /** Nomes exibidos no convite (ex: ["Talita", "Kel"]) */
    anfitrioes: { type: [String], default: [] },
    iniciais: { type: String, trim: true, default: "" },

    data: { type: Date },

    // Campos que só alguns tipos de evento usam (ver `campos` em lib/tiposEvento.ts)
    /** Aniversário: idade que o aniversariante completa */
    idade: { type: Number, min: 0, max: 130, default: null },
    /** Chá de bebê: nome do bebê */
    homenageado: { type: String, trim: true, default: "" },
    /** Formatura: curso e instituição */
    instituicao: { type: String, trim: true, default: "" },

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

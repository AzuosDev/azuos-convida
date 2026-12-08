import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { MODOS_CARTAO } from "@/lib/cartao";
import { MODOS_RSVP } from "@/lib/rsvp";
import { TIPOS_CHAVE_PIX } from "@/lib/chavePix";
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

/**
 * Recebimento por Pix: o dinheiro do presente cai direto na conta do anfitrião,
 * sem gateway e sem taxa. A chave é guardada já no formato do BR Code
 * (ver lib/chavePix.ts); nome e cidade entram no QR code para o convidado
 * conferir o recebedor no app do banco antes de pagar.
 */
const PixSchema = new Schema(
  {
    chave: { type: String, trim: true, default: "" },
    tipoChave: { type: String, enum: TIPOS_CHAVE_PIX, default: "aleatoria" },
    /** Nome que aparece no app do banco do convidado (máx. 25 no BR Code) */
    nomeRecebedor: { type: String, trim: true, default: "" },
    /** Cidade do recebedor (máx. 15 no BR Code) */
    cidade: { type: String, trim: true, default: "" },
  },
  { _id: false }
);

/**
 * Cartão, opcional:
 *   nenhum       — só Pix
 *   link         — link de pagamento do próprio anfitrião (Mercado Pago,
 *                  InfinitePay, PagBank...). A Azuos só manda o convidado para lá.
 *   mercadopago  — Checkout Pro na conta do anfitrião (Fase 3; ver lib/cartao.ts)
 */
const CartaoSchema = new Schema(
  {
    modo: { type: String, enum: MODOS_CARTAO, default: "nenhum" },
    link: { type: String, trim: true, default: "" },
    /** Somar a taxa do cartão ao valor do presente (só no cartão) */
    repassarTaxa: { type: Boolean, default: false },
    taxaPercentual: { type: Number, default: 0, min: 0, max: 30 },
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

    // ---------------------- confirmação de presença ----------------------
    /** Por onde o convidado confirma: formulário no site, WhatsApp ou os dois */
    modoRsvp: { type: String, enum: MODOS_RSVP, default: "ambos" },
    /** Até quando o convite aceita confirmação; null = sem prazo */
    rsvpPrazo: { type: Date, default: null },
    // WhatsApp do anfitrião para confirmar (só números, com DDI 55)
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

    // ----------------------- recebimento dos presentes -----------------------
    pix: { type: PixSchema, default: () => ({}) },
    cartao: { type: CartaoSchema, default: () => ({}) },
  },
  { timestamps: true }
);

export type EventoDoc = InferSchemaType<typeof EventoSchema> & { _id: string };

export const Evento: Model<EventoDoc> =
  (models.Evento as Model<EventoDoc>) || model<EventoDoc>("Evento", EventoSchema);

export default Evento;

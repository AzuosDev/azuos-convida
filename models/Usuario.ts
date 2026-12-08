import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

export const PLANOS = ["gratis", "pro"] as const;
export type Plano = (typeof PLANOS)[number];

/** Papel da conta. "admin" é só da equipe Azuos — veja scripts/tornar-admin.ts. */
export const PAPEIS = ["anfitriao", "admin"] as const;
export type Papel = (typeof PAPEIS)[number];

/**
 * Conta Mercado Pago do anfitrião (OAuth), usada pelo modo "mercadopago" do
 * cartão: a cobrança é criada com o token DELE, então o dinheiro do presente
 * cai na conta dele e a Azuos só retém a comissão do plano (marketplace_fee).
 *
 * Os dois tokens são guardados criptografados (AES-256-GCM, ENCRYPTION_KEY —
 * ver lib/cripto.ts). Quem lê e renova é lib/contaMercadoPago.ts; nada no
 * painel nem nas telas recebe esses valores.
 */
const MercadoPagoSchema = new Schema(
  {
    /** Id da conta no Mercado Pago (user_id do OAuth) */
    mpUserId: { type: String, trim: true, default: "" },
    /** access_token criptografado */
    accessToken: { type: String, default: "" },
    /** refresh_token criptografado */
    refreshToken: { type: String, default: "" },
    /** Quando o access_token vence (a renovação é automática) */
    expiraEm: { type: Date, default: null },
    /** public_key da conta — não é segredo, fica em claro */
    publicKey: { type: String, trim: true, default: "" },
    escopo: { type: String, trim: true, default: "" },
    /** false = credenciais de teste (sandbox do Mercado Pago) */
    producao: { type: Boolean, default: true },
    conectadoEm: { type: Date, default: null },
  },
  { _id: false }
);

const UsuarioSchema = new Schema(
  {
    nome: { type: String, trim: true, default: "" },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    /** Hash bcrypt. Vazio quando a conta só entra pelo Google. */
    senhaHash: { type: String, default: "" },
    /** WhatsApp do anfitrião, só números com DDI (ex: 5588996406673).
     *  Obrigatório no cadastro: é por ele que a Azuos fala sobre a publicação. */
    telefone: { type: String, trim: true, default: "" },
    /** URL da foto vinda do Google */
    imagem: { type: String, trim: true, default: "" },
    /** Provedores já usados por esta conta: "credenciais" | "google" */
    provedores: { type: [String], default: [] },
    plano: { type: String, enum: PLANOS, default: "gratis" },
    /** Até quando o plano pago vale. null = sem validade (plano grátis ou vitalício). */
    planoValidade: { type: Date, default: null },
    papel: { type: String, enum: PAPEIS, default: "anfitriao", index: true },
    /** Conta bloqueada pelo admin: não entra na plataforma. */
    bloqueado: { type: Boolean, default: false, index: true },
    motivoBloqueio: { type: String, trim: true, default: "" },

    /** Conta Mercado Pago conectada por OAuth (ver MercadoPagoSchema acima) */
    mercadoPago: { type: MercadoPagoSchema, default: () => ({}) },
  },
  { timestamps: true, collection: "usuarios" }
);

export type UsuarioDoc = InferSchemaType<typeof UsuarioSchema> & { _id: string };

export const Usuario: Model<UsuarioDoc> =
  (models.Usuario as Model<UsuarioDoc>) || model<UsuarioDoc>("Usuario", UsuarioSchema);

export default Usuario;

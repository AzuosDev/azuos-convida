import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

export const PLANOS = ["gratis", "pro"] as const;
export type Plano = (typeof PLANOS)[number];

/** Papel da conta. "admin" é só da equipe Azuos — veja scripts/tornar-admin.ts. */
export const PAPEIS = ["anfitriao", "admin"] as const;
export type Papel = (typeof PAPEIS)[number];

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
  },
  { timestamps: true, collection: "usuarios" }
);

export type UsuarioDoc = InferSchemaType<typeof UsuarioSchema> & { _id: string };

export const Usuario: Model<UsuarioDoc> =
  (models.Usuario as Model<UsuarioDoc>) || model<UsuarioDoc>("Usuario", UsuarioSchema);

export default Usuario;

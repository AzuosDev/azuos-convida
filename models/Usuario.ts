import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

export const PLANOS = ["gratis", "pro"] as const;
export type Plano = (typeof PLANOS)[number];

const UsuarioSchema = new Schema(
  {
    nome: { type: String, trim: true, default: "" },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    /** Hash bcrypt. Vazio quando a conta só entra pelo Google. */
    senhaHash: { type: String, default: "" },
    /** URL da foto vinda do Google */
    imagem: { type: String, trim: true, default: "" },
    /** Provedores já usados por esta conta: "credenciais" | "google" */
    provedores: { type: [String], default: [] },
    plano: { type: String, enum: PLANOS, default: "gratis" },
  },
  { timestamps: true, collection: "usuarios" }
);

export type UsuarioDoc = InferSchemaType<typeof UsuarioSchema> & { _id: string };

export const Usuario: Model<UsuarioDoc> =
  (models.Usuario as Model<UsuarioDoc>) || model<UsuarioDoc>("Usuario", UsuarioSchema);

export default Usuario;

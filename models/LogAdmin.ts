import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

/** Toda ação do admin vira uma linha aqui. Só leitura na tela /admin/registro. */
export const ACOES_ADMIN = [
  "plano-usuario",
  "bloquear-usuario",
  "desbloquear-usuario",
  "bloquear-evento",
  "desbloquear-evento",
  "despublicar-evento",
  "editar-plano",
  "ver-como-anfitriao",
  "confirmar-pagamento",
  "recusar-pagamento",
  "publicar-cortesia",
  "estender-validade",
  "editar-ajustes",
  "exportar-financeiro",
] as const;

export type AcaoAdmin = (typeof ACOES_ADMIN)[number];

const LogAdminSchema = new Schema(
  {
    adminId: { type: Schema.Types.ObjectId, ref: "Usuario", required: true, index: true },
    adminEmail: { type: String, trim: true, default: "" },
    acao: { type: String, enum: ACOES_ADMIN, required: true, index: true },
    /** O que foi mexido: "usuario:<id>", "evento:<id>", "plano:<chave>" */
    alvo: { type: String, trim: true, default: "" },
    /** Nome legível do alvo, para a tela não precisar buscar de novo */
    alvoRotulo: { type: String, trim: true, default: "" },
    detalhes: { type: String, trim: true, default: "" },
    data: { type: Date, default: () => new Date(), index: true },
  },
  { collection: "logsadmin" }
);

export type LogAdminDoc = InferSchemaType<typeof LogAdminSchema> & { _id: string };

export const LogAdmin: Model<LogAdminDoc> =
  (models.LogAdmin as Model<LogAdminDoc>) || model<LogAdminDoc>("LogAdmin", LogAdminSchema);

export default LogAdmin;

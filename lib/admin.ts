// Painel admin da Azuos: autorização e registro de ações.
//
// Regra da fase: NENHUMA rota de /api/admin confia no middleware. Toda uma
// delas chama `exigirAdmin()`, que confere o papel direto no banco — o JWT
// pode ter sido emitido antes de o papel mudar.
import { isValidObjectId } from "mongoose";
import { auth } from "@/auth";
import { conectar } from "./db";
import { ErroHttp } from "./erro";
import LogAdmin, { type AcaoAdmin } from "@/models/LogAdmin";
import Usuario from "@/models/Usuario";

export type AdminSessao = { id: string; nome: string; email: string };

/** Admin logado, ou null. Confere o papel no banco, não só na sessão. */
export async function adminDaSessao(): Promise<AdminSessao | null> {
  const sessao = await auth();
  const id = sessao?.user?.id;
  if (!id || !isValidObjectId(id)) return null;

  await conectar();
  const conta = await Usuario.findById(id).select("nome email papel bloqueado").lean();
  if (!conta || conta.papel !== "admin" || conta.bloqueado) return null;

  return { id: String(conta._id), nome: String(conta.nome ?? ""), email: String(conta.email) };
}

/**
 * Exige admin. Responde 404, nunca 403: para quem não é da equipe, o painel
 * admin simplesmente não existe.
 */
export async function exigirAdmin(): Promise<AdminSessao> {
  const admin = await adminDaSessao();
  if (!admin) throw new ErroHttp(404, "Não encontrado.");
  return admin;
}

/** Grava a ação no LogAdmin. Chamado por toda rota que muda alguma coisa. */
export async function registrarLog(
  admin: AdminSessao,
  acao: AcaoAdmin,
  alvo: string,
  alvoRotulo: string,
  detalhes = ""
) {
  try {
    await conectar();
    await LogAdmin.create({
      adminId: admin.id,
      adminEmail: admin.email,
      acao,
      alvo,
      alvoRotulo,
      detalhes,
      data: new Date(),
    });
  } catch (erro) {
    // O registro não pode derrubar a ação do admin — mas tem que aparecer no log.
    console.error("LogAdmin:", erro);
  }
}

export { ErroHttp } from "./erro";

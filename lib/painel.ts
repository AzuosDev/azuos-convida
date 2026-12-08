// Autorização das rotas do painel.
// Regra da fase: NENHUMA rota do painel toca num evento sem conferir que ele
// pertence ao usuário logado.
import { isValidObjectId } from "mongoose";
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import Evento from "@/models/Evento";
import Usuario, { type Papel, type Plano } from "@/models/Usuario";
import { conectar } from "./db";
import { ErroHttp } from "./erro";

export { ErroHttp } from "./erro";

export type UsuarioSessao = {
  id: string;
  nome: string;
  email: string;
  plano: Plano;
  papel: Papel;
};

/** Usuário logado, ou null. */
export async function usuarioDaSessao(): Promise<UsuarioSessao | null> {
  const sessao = await auth();
  const id = sessao?.user?.id;
  if (!id) return null;
  return {
    id,
    nome: sessao.user.name ?? "",
    email: sessao.user.email ?? "",
    plano: sessao.user.plano ?? "gratis",
    papel: sessao.user.papel ?? "anfitriao",
  };
}

/** A conta está bloqueada pelo admin? Lido no banco: o JWT não acompanha. */
export async function contaBloqueada(id: string): Promise<string | null> {
  if (!isValidObjectId(id)) return null;
  await conectar();
  const conta = await Usuario.findById(id).select("bloqueado motivoBloqueio").lean();
  if (!conta?.bloqueado) return null;
  return String(conta.motivoBloqueio ?? "") || "Conta bloqueada.";
}

export async function exigirUsuario(): Promise<UsuarioSessao> {
  const usuario = await usuarioDaSessao();
  if (!usuario) throw new ErroHttp(401, "Faça login para continuar.");
  // Bloqueio do admin vale na hora, mesmo com a sessão já emitida.
  if (await contaBloqueada(usuario.id))
    throw new ErroHttp(403, "Esta conta está bloqueada. Fale com o suporte da Azuos.");
  return usuario;
}

/** Carrega o evento garantindo que ele é do usuário logado. */
export async function exigirEvento(idEvento: string) {
  const usuario = await exigirUsuario();
  if (!isValidObjectId(idEvento)) throw new ErroHttp(404, "Evento não encontrado.");

  await conectar();
  const evento = await Evento.findOne({ _id: idEvento, anfitriaoId: usuario.id });
  if (!evento) throw new ErroHttp(404, "Evento não encontrado.");
  return { usuario, evento };
}

/** Converte erros em resposta JSON. Envolve o corpo de toda rota do painel. */
export async function executar(fn: () => Promise<Response>) {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof ErroHttp) return NextResponse.json({ erro: e.message }, { status: e.status });
    console.error("Painel:", e);
    return NextResponse.json({ erro: "Erro inesperado. Tente de novo." }, { status: 500 });
  }
}

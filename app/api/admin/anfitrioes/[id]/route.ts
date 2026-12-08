// Plano e bloqueio de uma conta. Só admin — `exigirAdmin` confere no banco.
import { isValidObjectId } from "mongoose";
import { NextResponse } from "next/server";
import { exigirAdmin, registrarLog } from "@/lib/admin";
import { ErroHttp } from "@/lib/erro";
import { executar } from "@/lib/painel";
import Evento from "@/models/Evento";
import Usuario, { PLANOS, type Plano } from "@/models/Usuario";

type Contexto = { params: { id: string } };

/** "2026-12-31" -> Date, ou null quando vazio. */
function dataValidade(valor: unknown) {
  const texto = String(valor ?? "").trim();
  if (!texto) return null;
  const data = new Date(`${texto}T23:59:59-03:00`);
  if (Number.isNaN(data.getTime())) throw new ErroHttp(400, "Data de validade inválida.");
  return data;
}

export async function PATCH(req: Request, { params }: Contexto) {
  return executar(async () => {
    const admin = await exigirAdmin();
    if (!isValidObjectId(params.id)) throw new ErroHttp(404, "Conta não encontrada.");

    const conta = await Usuario.findById(params.id);
    if (!conta) throw new ErroHttp(404, "Conta não encontrada.");

    const corpo = (await req.json().catch(() => ({}))) as Record<string, unknown>;

    if (corpo.plano !== undefined) {
      const plano = String(corpo.plano) as Plano;
      if (!(PLANOS as readonly string[]).includes(plano))
        throw new ErroHttp(400, "Plano inválido.");

      const validade = plano === "gratis" ? null : dataValidade(corpo.planoValidade);
      const antes = `${conta.plano}${conta.planoValidade ? ` até ${new Date(conta.planoValidade).toLocaleDateString("pt-BR")}` : ""}`;

      conta.plano = plano;
      conta.planoValidade = validade;
      await conta.save();

      await registrarLog(
        admin,
        "plano-usuario",
        `usuario:${conta._id}`,
        conta.email,
        `${antes} -> ${plano}${validade ? ` até ${validade.toLocaleDateString("pt-BR")}` : ""}`
      );
      return NextResponse.json({ ok: true, plano: conta.plano });
    }

    if (corpo.bloqueado !== undefined) {
      const bloquear = Boolean(corpo.bloqueado);

      if (bloquear) {
        if (conta.papel === "admin")
          throw new ErroHttp(400, "Não dá para bloquear uma conta de admin.");
        if (String(conta._id) === admin.id)
          throw new ErroHttp(400, "Não dá para bloquear a sua própria conta.");

        const motivo = String(corpo.motivo ?? "").trim().slice(0, 300);
        if (motivo.length < 3) throw new ErroHttp(400, "Escreva o motivo do bloqueio.");

        conta.bloqueado = true;
        conta.motivoBloqueio = motivo;
        await conta.save();
        // Conta bloqueada não deixa convite no ar.
        await Evento.updateMany({ anfitriaoId: conta._id, publicado: true }, { $set: { publicado: false } });

        await registrarLog(admin, "bloquear-usuario", `usuario:${conta._id}`, conta.email, motivo);
      } else {
        conta.bloqueado = false;
        conta.motivoBloqueio = "";
        await conta.save();
        await registrarLog(admin, "desbloquear-usuario", `usuario:${conta._id}`, conta.email);
      }

      return NextResponse.json({ ok: true, bloqueado: conta.bloqueado });
    }

    throw new ErroHttp(400, "Nada para mudar.");
  });
}

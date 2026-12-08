// Editar, ativar/desativar e excluir um presente.
import { isValidObjectId } from "mongoose";
import { NextResponse } from "next/server";
import { ErroHttp } from "@/lib/erro";
import { executar, exigirEvento } from "@/lib/painel";
import { limitesDaConta } from "@/lib/planos";
import { presentePainel } from "@/lib/presentes";
import { normalizarPresente, validarImagem } from "@/lib/validacaoEvento";
import Presente from "@/models/Presente";

type Contexto = { params: { id: string; presenteId: string } };

async function carregar({ id, presenteId }: Contexto["params"]) {
  const { usuario } = await exigirEvento(id);
  if (!isValidObjectId(presenteId)) throw new ErroHttp(404, "Presente não encontrado.");
  const presente = await Presente.findOne({ _id: presenteId, eventoId: id });
  if (!presente) throw new ErroHttp(404, "Presente não encontrado.");
  return { presente, usuario };
}

export async function PATCH(req: Request, { params }: Contexto) {
  return executar(async () => {
    const { presente, usuario } = await carregar(params);
    const corpo = (await req.json().catch(() => ({}))) as Record<string, unknown>;

    // Só ativar/desativar: não exige revalidar nome e valor.
    if (Object.keys(corpo).length === 1 && corpo.ativo !== undefined) {
      presente.ativo = Boolean(corpo.ativo);
    } else if (Object.keys(corpo).length === 1 && corpo.imagem !== undefined) {
      presente.imagem = validarImagem(corpo.imagem);
    } else {
      Object.assign(presente, normalizarPresente(corpo));
      // Cotas por presente são de plano pago.
      if (!(await limitesDaConta(usuario.plano)).cotas) presente.cotas = null;
    }

    await presente.save();
    return NextResponse.json({ presente: presentePainel(presente.toObject()) });
  });
}

export async function DELETE(_req: Request, { params }: Contexto) {
  return executar(async () => {
    const { presente } = await carregar(params);
    await presente.deleteOne();
    return NextResponse.json({ ok: true });
  });
}

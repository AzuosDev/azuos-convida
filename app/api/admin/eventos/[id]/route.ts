// Despublicar e bloquear/desbloquear uma festa (ex: denúncia). Só admin.
import { isValidObjectId } from "mongoose";
import { NextResponse } from "next/server";
import { exigirAdmin, registrarLog } from "@/lib/admin";
import { ErroHttp } from "@/lib/erro";
import { executar } from "@/lib/painel";
import { sincronizarEspelho } from "@/lib/publicacao";
import Evento from "@/models/Evento";

type Contexto = { params: { id: string } };

export async function PATCH(req: Request, { params }: Contexto) {
  return executar(async () => {
    const admin = await exigirAdmin();
    if (!isValidObjectId(params.id)) throw new ErroHttp(404, "Festa não encontrada.");

    const evento = await Evento.findById(params.id);
    if (!evento) throw new ErroHttp(404, "Festa não encontrada.");

    const corpo = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const rotulo = `/${evento.slug}`;

    if (corpo.bloqueado !== undefined) {
      const bloquear = Boolean(corpo.bloqueado);

      if (bloquear) {
        const motivo = String(corpo.motivo ?? "").trim().slice(0, 300);
        if (motivo.length < 3) throw new ErroHttp(400, "Escreva o motivo do bloqueio.");

        evento.bloqueado = true;
        evento.motivoBloqueio = motivo;
        // O convite sai do ar na hora: a página pública também filtra `bloqueado`.
        // `statusPublicacao` fica como está — desbloquear devolve o que foi pago.
        sincronizarEspelho(evento);
        await evento.save();
        await registrarLog(admin, "bloquear-evento", `evento:${evento._id}`, rotulo, motivo);
      } else {
        evento.bloqueado = false;
        evento.motivoBloqueio = "";
        sincronizarEspelho(evento);
        await evento.save();
        await registrarLog(admin, "desbloquear-evento", `evento:${evento._id}`, rotulo);
      }

      return NextResponse.json({ ok: true, bloqueado: evento.bloqueado });
    }

    if (corpo.publicado !== undefined) {
      // O admin só despublica. Publicar passa por /api/admin/pedidos (pagamento).
      if (corpo.publicado) throw new ErroHttp(400, "Publique pela tela de Pedidos.");
      evento.statusPublicacao = "rascunho";
      sincronizarEspelho(evento);
      await evento.save();
      await registrarLog(
        admin,
        "despublicar-evento",
        `evento:${evento._id}`,
        rotulo,
        String(corpo.motivo ?? "").trim().slice(0, 300)
      );
      return NextResponse.json({ ok: true, publicado: false });
    }

    throw new ErroHttp(400, "Nada para mudar.");
  });
}

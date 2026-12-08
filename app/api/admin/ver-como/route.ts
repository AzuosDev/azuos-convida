// Registra que o admin abriu o convite de um anfitrião para dar suporte.
// A visualização em si é a prévia (/previa/<id>), que é somente leitura.
import { isValidObjectId } from "mongoose";
import { NextResponse } from "next/server";
import { exigirAdmin, registrarLog } from "@/lib/admin";
import { ErroHttp } from "@/lib/erro";
import { executar } from "@/lib/painel";
import Evento from "@/models/Evento";

export async function POST(req: Request) {
  return executar(async () => {
    const admin = await exigirAdmin();
    const corpo = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const eventoId = String(corpo.eventoId ?? "");

    if (!isValidObjectId(eventoId)) throw new ErroHttp(404, "Festa não encontrada.");
    const evento = await Evento.findById(eventoId).select("slug").lean();
    if (!evento) throw new ErroHttp(404, "Festa não encontrada.");

    await registrarLog(
      admin,
      "ver-como-anfitriao",
      `evento:${eventoId}`,
      `/${String(evento.slug)}`,
      "somente leitura"
    );

    return NextResponse.json({ ok: true });
  });
}

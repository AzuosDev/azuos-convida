// Criação de evento. A listagem é renderizada no servidor em /painel.
import { NextResponse } from "next/server";
import { ErroHttp } from "@/lib/erro";
import { executar, exigirUsuario } from "@/lib/painel";
import { limitesDaConta, temasPermitidos } from "@/lib/planos";
import { slugDisponivel, slugUnico, validarSlug } from "@/lib/slug";
import { ehTipoEvento } from "@/lib/tiposEvento";
import { normalizarEvento } from "@/lib/validacaoEvento";
import Evento from "@/models/Evento";
import { listaDeTemas, temaDoTipo, temas } from "@/temas";

export async function POST(req: Request) {
  return executar(async () => {
    const usuario = await exigirUsuario();
    const corpo = (await req.json().catch(() => ({}))) as Record<string, unknown>;

    if (!ehTipoEvento(corpo.tipo)) throw new ErroHttp(400, "Escolha o tipo de evento.");
    const dados = normalizarEvento(corpo, corpo.tipo);

    // Endereço do convite: o que o anfitrião digitou ou um gerado a partir dos nomes.
    const pedido = String(corpo.slug ?? "").trim().toLowerCase();
    let slug: string;
    if (pedido) {
      const erro = validarSlug(pedido);
      if (erro) throw new ErroHttp(400, erro);
      if (!(await slugDisponivel(pedido))) throw new ErroHttp(409, "Este endereço já está em uso.");
      slug = pedido;
    } else {
      slug = await slugUnico(dados.anfitrioes.join(" e "));
    }

    // O tema que o assistente manda passa pelo plano aqui também: a lista do
    // navegador já vem filtrada, mas quem decide é o servidor.
    const tema = String(corpo.tema ?? "");
    const liberados = temasPermitidos(
      listaDeTemas.map((t) => t.slug),
      await limitesDaConta(usuario.plano)
    );
    if (tema && temas[tema] && !liberados.includes(tema))
      throw new ErroHttp(403, "Este tema é dos planos pagos. Escolha um dos temas liberados.");

    const evento = await Evento.create({
      ...dados,
      slug,
      // Sem tema escolhido, vale o tema indicado para o tipo da festa.
      tema: temas[tema] ? tema : temaDoTipo(corpo.tipo),
      anfitriaoId: usuario.id,
      publicado: false,
    });

    return NextResponse.json({ id: String(evento._id), slug: evento.slug }, { status: 201 });
  });
}

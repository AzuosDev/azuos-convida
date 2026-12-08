// Confirmação de presença feita no próprio convite.
//
// Rota pública: quem chama é o convidado, de dentro do formulário do tema.
// O que o navegador manda é só o que o convidado escreveu — o modo e o prazo
// de confirmação são lidos do evento aqui (ver lib/rsvp.ts).
//
// Reenviar não duplica: a mesma pessoa (mesmo nome e mesmo WhatsApp) corrige a
// resposta que já tinha dado, em vez de aparecer duas vezes na lista.
import { NextResponse } from "next/server";
import { conectar } from "@/lib/db";
import { ErroHttp } from "@/lib/erro";
import { buscarEventoPublicado } from "@/lib/evento";
import { limitarPorIp } from "@/lib/limiteTaxa";
import { normalizarConfirmacao } from "@/lib/rsvp";
import Confirmacao from "@/models/Confirmacao";

export async function POST(req: Request) {
  try {
    // Uma confirmação a cada poucos segundos por IP: freia o reenvio acidental
    // e o script bobo que tentaria encher a lista do anfitrião.
    limitarPorIp(req, "rsvp", { maximo: 6, segundos: 60 });

    const corpo = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const slug = String(corpo.slug ?? "").trim().toLowerCase();

    const evento = await buscarEventoPublicado(slug);
    if (!evento) throw new ErroHttp(404, "Convite não encontrado.");

    if (!evento.rsvp.formulario)
      throw new ErroHttp(
        400,
        evento.rsvp.encerrado
          ? `O prazo para confirmar presença terminou em ${evento.rsvp.prazo}.`
          : "Este convite não recebe confirmação pelo site."
      );

    const dados = normalizarConfirmacao(corpo);

    await conectar();
    await Confirmacao.findOneAndUpdate(
      { eventoId: evento.id, nome: dados.nome, telefone: dados.telefone },
      { $set: dados, $setOnInsert: { eventoId: evento.id } },
      { upsert: true, new: true }
    );

    return NextResponse.json({ ok: true });
  } catch (erro) {
    if (erro instanceof ErroHttp)
      return NextResponse.json({ erro: erro.message }, { status: erro.status });
    console.error("RSVP:", erro);
    return NextResponse.json({ erro: "Erro inesperado. Tente de novo." }, { status: 500 });
  }
}

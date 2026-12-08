// Edição e exclusão de um evento.
// `exigirEvento` garante que o evento é do usuário logado.
// Publicar NÃO acontece aqui: é pago por festa e passa por
// /api/painel/eventos/[id]/publicacao (ver lib/cobranca.ts).
import { NextResponse } from "next/server";
import { ErroHttp } from "@/lib/erro";
import { executar, exigirEvento } from "@/lib/painel";
import { limitesDaConta, temasPermitidos } from "@/lib/planos";
import { slugDisponivel, validarSlug } from "@/lib/slug";
import { normalizarRecebimento } from "@/lib/recebimento";
import { ehTipoEvento } from "@/lib/tiposEvento";
import { situacaoDoEvento } from "@/lib/publicacao";
import { normalizarEvento, validarImagem } from "@/lib/validacaoEvento";
import Confirmacao from "@/models/Confirmacao";
import Presente from "@/models/Presente";
import { listaDeTemas, temas } from "@/temas";

type Contexto = { params: { id: string } };

export async function PATCH(req: Request, { params }: Contexto) {
  return executar(async () => {
    const { usuario, evento } = await exigirEvento(params.id);
    const corpo = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const limites = await limitesDaConta(usuario.plano);

    // O anfitrião não liga nem desliga o convite por aqui.
    if (corpo.publicado !== undefined)
      throw new ErroHttp(400, "Use a tela de publicação para colocar o convite no ar.");

    // Com pedido de pagamento aberto o convite fica travado: o que a Azuos vai
    // publicar precisa ser o que o anfitrião pediu. Cancelar o pedido libera.
    // A exceção é a aba Recebimento: corrigir a chave Pix errada não muda o
    // convite, e travar isso deixaria o anfitrião sem como receber.
    const soRecebimento =
      corpo.recebimento !== undefined &&
      ["dados", "slug", "tipo", "tema", "fotos"].every((campo) => corpo[campo] === undefined);

    if (!soRecebimento && situacaoDoEvento(evento) === "aguardando_pagamento")
      throw new ErroHttp(
        409,
        "Há um pedido de publicação em aberto. Cancele o pedido para voltar a editar."
      );

    if (corpo.tipo !== undefined) {
      if (!ehTipoEvento(corpo.tipo)) throw new ErroHttp(400, "Tipo de evento inválido.");
      evento.tipo = corpo.tipo;
    }

    if (corpo.slug !== undefined) {
      const slug = String(corpo.slug).trim().toLowerCase();
      const erro = validarSlug(slug);
      if (erro) throw new ErroHttp(400, erro);
      if (!(await slugDisponivel(slug, params.id)))
        throw new ErroHttp(409, "Este endereço já está em uso.");
      evento.slug = slug;
    }

    if (corpo.tema !== undefined) {
      const tema = String(corpo.tema);
      if (!temas[tema]) throw new ErroHttp(400, "Tema inválido.");
      const liberados = temasPermitidos(
        listaDeTemas.map((t) => t.slug),
        limites,
        String(evento.tema ?? "")
      );
      if (!liberados.includes(tema))
        throw new ErroHttp(403, "Este tema é dos planos pagos. Mude de plano para usá-lo.");
      evento.tema = tema;
    }

    // As fotos são salvas isoladamente (a aba Fotos não manda o resto do formulário).
    if (corpo.fotos !== undefined) {
      const fotos = (corpo.fotos ?? {}) as Record<string, unknown>;
      evento.fotos = {
        topo: validarImagem(fotos.topo),
        meio: validarImagem(fotos.meio),
        final: validarImagem(fotos.final),
      };
    }

    // Onde o anfitrião recebe os presentes (Pix dele e/ou link de cartão).
    if (corpo.recebimento !== undefined) {
      const { pix, cartao } = normalizarRecebimento(corpo.recebimento);
      evento.set("pix", pix);
      evento.set("cartao", cartao);
    }

    if (corpo.dados !== undefined) {
      const dados = corpo.dados as Record<string, unknown>;
      Object.assign(evento, normalizarEvento(dados, evento.tipo));
    }

    await evento.save();
    return NextResponse.json({ ok: true, slug: evento.slug, publicado: evento.publicado });
  });
}

export async function DELETE(_req: Request, { params }: Contexto) {
  return executar(async () => {
    const { evento } = await exigirEvento(params.id);
    await Presente.deleteMany({ eventoId: params.id });
    await Confirmacao.deleteMany({ eventoId: params.id });
    await evento.deleteOne();
    return NextResponse.json({ ok: true });
  });
}

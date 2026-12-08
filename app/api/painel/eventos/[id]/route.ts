// Edição, publicação e exclusão de um evento.
// `exigirEvento` garante que o evento é do usuário logado.
import { NextResponse } from "next/server";
import { ErroHttp } from "@/lib/erro";
import { executar, exigirEvento } from "@/lib/painel";
import { slugDisponivel, validarSlug } from "@/lib/slug";
import { ehTipoEvento } from "@/lib/tiposEvento";
import {
  normalizarEvento,
  pendenciasParaPublicar,
  validarImagem,
} from "@/lib/validacaoEvento";
import Presente from "@/models/Presente";
import { temas } from "@/temas";

type Contexto = { params: { id: string } };

export async function PATCH(req: Request, { params }: Contexto) {
  return executar(async () => {
    const { evento } = await exigirEvento(params.id);
    const corpo = (await req.json().catch(() => ({}))) as Record<string, unknown>;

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

    if (corpo.dados !== undefined) {
      const dados = corpo.dados as Record<string, unknown>;
      Object.assign(evento, normalizarEvento(dados, evento.tipo));
    }

    if (corpo.publicado !== undefined) {
      const publicar = Boolean(corpo.publicado);
      if (publicar) {
        const faltando = pendenciasParaPublicar(evento);
        if (faltando.length)
          throw new ErroHttp(400, `Antes de publicar, preencha: ${faltando.join(", ")}.`);
      }
      evento.publicado = publicar;
    }

    await evento.save();
    return NextResponse.json({ ok: true, slug: evento.slug, publicado: evento.publicado });
  });
}

export async function DELETE(_req: Request, { params }: Contexto) {
  return executar(async () => {
    const { evento } = await exigirEvento(params.id);
    await Presente.deleteMany({ eventoId: params.id });
    await evento.deleteOne();
    return NextResponse.json({ ok: true });
  });
}

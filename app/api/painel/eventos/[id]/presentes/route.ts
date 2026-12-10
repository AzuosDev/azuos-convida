// Presentes do evento: criar, aplicar sugestões do tipo e reordenar.
import { NextResponse } from "next/server";
import { ErroHttp } from "@/lib/erro";
import { executar, exigirEvento } from "@/lib/painel";
import { limitesDaConta } from "@/lib/planos";
import { presentePainel } from "@/lib/presentes";
import { TIPOS } from "@/lib/tiposEvento";
import { normalizarPresente } from "@/lib/validacaoEvento";
import Presente from "@/models/Presente";

type Contexto = { params: { id: string } };

/** Teto absoluto, mesmo em plano ilimitado — a tela do convidado tem limite. */
const TETO_PRESENTES = 120;

async function proximaOrdem(eventoId: string) {
  const ultimo = await Presente.findOne({ eventoId }).sort({ ordem: -1 }).lean();
  return (Number(ultimo?.ordem) || 0) + 1;
}

export async function POST(req: Request, { params }: Contexto) {
  return executar(async () => {
    const { usuario, evento } = await exigirEvento(params.id);
    const corpo = (await req.json().catch(() => ({}))) as Record<string, unknown>;

    // O limite é o do plano da conta (editável em /admin/planos).
    const limites = await limitesDaConta(usuario.plano);
    const limite = Math.min(limites.presentes ?? TETO_PRESENTES, TETO_PRESENTES);

    const total = await Presente.countDocuments({ eventoId: params.id });
    if (total >= limite)
      throw new ErroHttp(400, `O seu plano permite no máximo ${limite} presentes na lista.`);

    // Lista inicial sugerida para o tipo de evento — o anfitrião edita depois.
    if (corpo.aplicarSugestoes) {
      const sugestoes = TIPOS[evento.tipo].sugestoesPresentes.slice(0, limite - total);
      let ordem = await proximaOrdem(params.id);
      const criados = await Presente.insertMany(
        sugestoes.map((s) => ({
          eventoId: params.id,
          nome: s.nome,
          valor: s.valor,
          imagem: s.imagem,
          cotas: null,
          ativo: true,
          ordem: ordem++,
        }))
      );
      return NextResponse.json({ presentes: criados.map((d) => presentePainel(d.toObject())) });
    }

    const dados = normalizarPresente(corpo);
    const criado = await Presente.create({
      ...dados,
      // Cotas por presente são de plano pago.
      cotas: limites.cotas ? dados.cotas : null,
      eventoId: params.id,
      ordem: await proximaOrdem(params.id),
    });

    return NextResponse.json({ presente: presentePainel(criado.toObject()) }, { status: 201 });
  });
}

/** Reordena a lista. Recebe os ids na ordem desejada. */
export async function PUT(req: Request, { params }: Contexto) {
  return executar(async () => {
    await exigirEvento(params.id);
    const corpo = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const ids = Array.isArray(corpo.ids) ? corpo.ids.map(String) : [];
    if (!ids.length) throw new ErroHttp(400, "Nenhuma ordem informada.");

    await Presente.bulkWrite(
      ids.map((id, indice) => ({
        // o filtro inclui o eventoId: não dá para mexer em presente de outro evento
        updateOne: { filter: { _id: id, eventoId: params.id }, update: { $set: { ordem: indice } } },
      }))
    );

    return NextResponse.json({ ok: true });
  });
}

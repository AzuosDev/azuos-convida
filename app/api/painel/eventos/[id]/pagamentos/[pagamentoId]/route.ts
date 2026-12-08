// O anfitrião conferiu o extrato: confirma ou cancela um presente.
//
// No Pix direto e no link de cartão a Azuos não vê o dinheiro entrar, então é
// o anfitrião quem diz o que caiu — conferindo valor, nome e txid. No modo
// Mercado Pago quem confirma é o webhook, mas estas ações continuam valendo:
// é a saída quando a notificação não chega ou quando o convidado desistiu.
// Cancelar devolve a cota do presente na hora.
import { isValidObjectId } from "mongoose";
import { NextResponse } from "next/server";
import { ErroHttp } from "@/lib/erro";
import { executar, exigirEvento } from "@/lib/painel";
import Pagamento from "@/models/Pagamento";

type Contexto = { params: { id: string; pagamentoId: string } };

export async function PATCH(req: Request, { params }: Contexto) {
  return executar(async () => {
    // Confere que o evento é do usuário logado antes de tocar no presente.
    const { evento } = await exigirEvento(params.id);
    if (!isValidObjectId(params.pagamentoId))
      throw new ErroHttp(404, "Presente não encontrado.");

    const corpo = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const acao = String(corpo.acao ?? "");

    const pagamento = await Pagamento.findOne({
      _id: params.pagamentoId,
      eventoId: evento._id,
    });
    if (!pagamento) throw new ErroHttp(404, "Presente não encontrado.");

    if (acao === "confirmar") {
      pagamento.status = "confirmado";
      pagamento.confirmadoEm = new Date();
      pagamento.canceladoEm = null;
    } else if (acao === "cancelar") {
      pagamento.status = "cancelado";
      pagamento.canceladoEm = new Date();
      pagamento.confirmadoEm = null;
    } else if (acao === "reabrir") {
      // Confirmou ou cancelou por engano. A cobrança do Mercado Pago volta
      // para "pendente", que é o estado em que o webhook ainda decide.
      pagamento.status = pagamento.origem === "mercadopago" ? "pendente" : "informado";
      pagamento.confirmadoEm = null;
      pagamento.canceladoEm = null;
    } else {
      throw new ErroHttp(400, "Ação inválida.");
    }

    await pagamento.save();
    return NextResponse.json({ ok: true, status: pagamento.status });
  });
}

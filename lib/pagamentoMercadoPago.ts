// Põe o presente em dia com o que o Mercado Pago diz.
//
// Dois caminhos chegam aqui, e os dois gravam do mesmo jeito:
//   /api/mp/webhook  — o Mercado Pago avisou (caminho normal, em segundos)
//   a página de obrigado — rede de segurança: se a notificação não chegou, o
//     convidado que recarrega a página faz a Azuos perguntar.
//
// Em qualquer um deles a verdade vem de uma consulta à API com o token do
// anfitrião; nada do que chega de fora é gravado direto.
import { anfitriaoDoEvento, tokenDoAnfitriao } from "./contaMercadoPago";
import { conectar } from "./db";
import {
  buscarPagamentoPorReferencia,
  metodoDoPagamentoMp,
  statusDoPagamentoMp,
  type PagamentoMp,
} from "./mercadopago";
import Pagamento, { type StatusPagamento } from "@/models/Pagamento";

type RegistroPagamento = {
  _id: string;
  status: string;
  confirmadoEm?: Date | null;
  canceladoEm?: Date | null;
};

/**
 * Grava no presente o que o Mercado Pago respondeu. Idempotente: o status
 * final é sempre o que o MP diz (não é um contador) e o `mpPaymentId` é único
 * na coleção, então a mesma notificação repetida não muda nada.
 */
export async function aplicarPagamentoMp(
  registro: RegistroPagamento,
  pagamentoMp: PagamentoMp
): Promise<{ status: StatusPagamento; detalhe: string }> {
  const novo = statusDoPagamentoMp(pagamentoMp.status);
  const atual = registro.status as StatusPagamento;

  // Notificação atrasada não desfaz um presente já resolvido. Estorno e
  // chargeback (que viram "cancelado") passam: aí o dinheiro saiu mesmo.
  if (novo === "pendente" && (atual === "confirmado" || atual === "cancelado"))
    return { status: atual, detalhe: "notificação antiga" };

  const mudanca: Record<string, unknown> = {
    status: novo,
    origem: "mercadopago",
    metodo: metodoDoPagamentoMp(pagamentoMp.tipoMetodo),
    mpStatus: pagamentoMp.status,
    confirmadoEm: novo === "confirmado" ? registro.confirmadoEm ?? new Date() : null,
    canceladoEm: novo === "cancelado" ? registro.canceladoEm ?? new Date() : null,
  };

  if (pagamentoMp.id) mudanca.mpPaymentId = pagamentoMp.id;
  // Líquido de verdade, já sem a taxa do MP e sem a comissão da Azuos.
  if (pagamentoMp.valorLiquido > 0) mudanca.valorLiquido = pagamentoMp.valorLiquido;

  try {
    await conectar();
    await Pagamento.updateOne({ _id: String(registro._id) }, { $set: mudanca });
  } catch (erro) {
    // mpPaymentId é único: se esbarrou, este pagamento do MP já está em outro
    // presente. Não é erro nosso, e insistir não resolve.
    if ((erro as { code?: number })?.code === 11000)
      return { status: atual, detalhe: "pagamento já registrado em outro presente" };
    throw erro;
  }

  return { status: novo, detalhe: novo === atual ? "sem mudança" : "atualizado" };
}

/**
 * Pergunta ao Mercado Pago como está este presente e grava a resposta.
 *
 * Só faz sentido para cobrança ainda pendente — e nunca derruba quem chamou:
 * é um reforço do webhook, não o caminho principal.
 */
export async function sincronizarPresenteMp(id: string) {
  try {
    await conectar();
    const registro = await Pagamento.findById(id).select(
      "status origem eventoId confirmadoEm canceladoEm"
    );
    if (!registro || registro.origem !== "mercadopago" || registro.status !== "pendente") return;

    const anfitriaoId = await anfitriaoDoEvento(String(registro.eventoId));
    if (!anfitriaoId) return;

    const token = await tokenDoAnfitriao(anfitriaoId);
    const pagamentoMp = await buscarPagamentoPorReferencia(token, String(registro._id));
    if (!pagamentoMp) return;

    await aplicarPagamentoMp(registro, pagamentoMp);
  } catch (erro) {
    console.error("Mercado Pago: falha ao sincronizar o presente", erro);
  }
}

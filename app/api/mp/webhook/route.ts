// O Mercado Pago avisa que um pagamento mudou.
//
// Nada do que chega aqui é levado a sério: a notificação só diz QUAL pagamento
// olhar. A verdade vem de uma consulta à API do Mercado Pago com o token do
// anfitrião certo — então uma notificação inventada, no máximo, faz a gente
// reler um pagamento que existe.
//
// Como achamos o anfitrião: a notificação traz só o id do pagamento do MP, e
// para consultá-lo já precisamos de um token. Por isso o `notification_url` da
// preferência leva `?p=<id do nosso Pagamento>` (ver lib/mercadopago.ts): por
// ele chegamos ao evento, ao anfitrião e ao token dele.
//
// Idempotência: o status final é sempre o que o MP diz (não é um contador), o
// `mpPaymentId` é único na coleção e o update só grava quando algo muda. O MP
// reenvia a mesma notificação várias vezes — e isso é inofensivo.
import { isValidObjectId } from "mongoose";
import { NextResponse } from "next/server";
import { anfitriaoDoEvento, tokenDoAnfitriao } from "@/lib/contaMercadoPago";
import { conectar } from "@/lib/db";
import { assinaturaDoWebhookValida, buscarPagamentoMp } from "@/lib/mercadopago";
import { aplicarPagamentoMp } from "@/lib/pagamentoMercadoPago";
import Pagamento from "@/models/Pagamento";

export const dynamic = "force-dynamic";

/** 200 sempre que não há o que fazer: o MP para de reenviar. */
const pronto = (detalhe: string) => NextResponse.json({ ok: true, detalhe });

export async function POST(req: Request) {
  const url = new URL(req.url);
  const corpo = (await req.json().catch(() => ({}))) as Record<string, any>;

  const tipo = String(url.searchParams.get("type") ?? corpo?.type ?? "");
  const idMp = String(url.searchParams.get("data.id") ?? corpo?.data?.id ?? "");

  // Outras notificações da conta (merchant_order, plan, subscription...) não
  // interessam: o presente é sempre um "payment".
  if (tipo && tipo !== "payment") return pronto("tipo ignorado");
  if (!idMp) return pronto("sem id");

  const assinatura = assinaturaDoWebhookValida(req.headers, idMp);
  if (!assinatura.ok) {
    console.warn("Mercado Pago webhook recusado:", assinatura.motivo);
    return NextResponse.json({ erro: "Assinatura inválida." }, { status: 401 });
  }
  if (assinatura.motivo === "sem-segredo")
    console.warn("Mercado Pago webhook sem MP_WEBHOOK_SECRET: assinatura não conferida.");

  try {
    await conectar();

    // O id do nosso registro vem na URL; nas reentregas de um pagamento já
    // ligado, o próprio mpPaymentId resolve.
    const idLocal = String(url.searchParams.get("p") ?? "");
    const registro = isValidObjectId(idLocal)
      ? await Pagamento.findById(idLocal)
      : await Pagamento.findOne({ mpPaymentId: idMp });

    if (!registro) return pronto("presente não encontrado");

    const anfitriaoId = await anfitriaoDoEvento(String(registro.eventoId));
    if (!anfitriaoId) return pronto("evento sem anfitrião");

    const token = await tokenDoAnfitriao(anfitriaoId);
    const pagamentoMp = await buscarPagamentoMp(token, idMp);
    // 404 com o token do anfitrião: o pagamento não é da conta dele.
    if (!pagamentoMp) return pronto("pagamento não é desta conta");

    // A cobrança tem de ser a deste presente. Sem isso, um id qualquer de
    // pagamento poderia confirmar o presente de outra pessoa.
    if (pagamentoMp.referenciaExterna !== String(registro._id))
      return pronto("pagamento de outro presente");

    // A gravação (e a decisão de não desfazer o que já foi resolvido) é a
    // mesma usada pela página de obrigado — ver lib/pagamentoMercadoPago.ts.
    const { status, detalhe } = await aplicarPagamentoMp(registro, pagamentoMp);
    return NextResponse.json({ ok: true, status, detalhe });
  } catch (erro) {
    // 500 só quando o erro é nosso: aí o MP reenvia mais tarde e dá certo.
    console.error("Mercado Pago webhook:", erro);
    return NextResponse.json({ erro: "Falha ao processar a notificação." }, { status: 500 });
  }
}

/** O Mercado Pago testa a URL com um GET antes de salvar a configuração. */
export async function GET() {
  return NextResponse.json({ ok: true });
}

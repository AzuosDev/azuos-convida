// Pedidos de publicação, do lado da Azuos. Só admin.
//
// `id` é o id do EVENTO: é ele que carrega o pedido aberto (codigoPedido,
// statusPublicacao). As mudanças passam sempre pelo provedor de cobrança, que
// cuida do evento, da Cobranca e da validade — ver lib/cobranca.ts.
import { isValidObjectId } from "mongoose";
import { NextResponse } from "next/server";
import { exigirAdmin, registrarLog } from "@/lib/admin";
import { provedorCobranca } from "@/lib/cobranca";
import { avisoConvitePublicado, enviarEmail } from "@/lib/email";
import { ErroHttp } from "@/lib/erro";
import { listarNomes } from "@/lib/formato";
import { executar } from "@/lib/painel";
import { sincronizarEspelho, textoValidade } from "@/lib/publicacao";
import { urlDoSite } from "@/lib/site";
import { FORMAS_PAGAMENTO, type FormaPagamento } from "@/models/Cobranca";
import Evento from "@/models/Evento";
import Usuario from "@/models/Usuario";

type Contexto = { params: { id: string } };

/** Formas que o admin pode escolher na mão (o resto é do sistema). */
const FORMAS_MANUAIS = FORMAS_PAGAMENTO.filter((f) => f !== "gratuito");

export async function PATCH(req: Request, { params }: Contexto) {
  return executar(async () => {
    const admin = await exigirAdmin();
    if (!isValidObjectId(params.id)) throw new ErroHttp(404, "Festa não encontrada.");

    const evento = await Evento.findById(params.id);
    if (!evento) throw new ErroHttp(404, "Festa não encontrada.");

    const corpo = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const acao = String(corpo.acao ?? "");
    const observacao = String(corpo.observacao ?? "").trim().slice(0, 300);
    const rotulo = `/${evento.slug}`;
    const codigo = String(evento.codigoPedido || "sem código");

    if (acao === "confirmar" || acao === "cortesia") {
      let forma: FormaPagamento = "cortesia";
      if (acao === "confirmar") {
        const escolhida = String(corpo.forma ?? "");
        if (!(FORMAS_MANUAIS as readonly string[]).includes(escolhida))
          throw new ErroHttp(400, "Escolha a forma de pagamento.");
        forma = escolhida as FormaPagamento;
      }

      const { expiraEm } = await provedorCobranca.confirmarPagamento(evento, {
        forma,
        observacao,
        confirmadoPor: admin.email,
      });

      await registrarLog(
        admin,
        acao === "cortesia" ? "publicar-cortesia" : "confirmar-pagamento",
        `evento:${evento._id}`,
        rotulo,
        [codigo, forma, observacao].filter(Boolean).join(" · ")
      );

      await avisarAnfitriao(evento, expiraEm);
      return NextResponse.json({ ok: true, status: "publicado" });
    }

    if (acao === "recusar") {
      await provedorCobranca.recusarPedido(evento, {
        observacao,
        confirmadoPor: admin.email,
      });
      await registrarLog(
        admin,
        "recusar-pagamento",
        `evento:${evento._id}`,
        rotulo,
        [codigo, observacao].filter(Boolean).join(" · ")
      );
      return NextResponse.json({ ok: true, status: "rascunho" });
    }

    if (acao === "estender") {
      const dias = Math.round(Number(corpo.dias));
      if (!Number.isFinite(dias) || dias < 1 || dias > 730)
        throw new ErroHttp(400, "Informe de 1 a 730 dias.");

      // Conta a partir do que for mais tarde: a validade atual ou hoje — assim
      // estender um convite já vencido o traz de volta ao ar.
      const atual = evento.expiraEm ? new Date(evento.expiraEm).getTime() : 0;
      const base = Math.max(atual, Date.now());
      evento.expiraEm = new Date(base + dias * 86400000);
      sincronizarEspelho(evento);
      await evento.save();

      await registrarLog(
        admin,
        "estender-validade",
        `evento:${evento._id}`,
        rotulo,
        `+${dias} dias · até ${textoValidade(evento.expiraEm)}${observacao ? ` · ${observacao}` : ""}`
      );
      return NextResponse.json({ ok: true, expiraEm: evento.expiraEm });
    }

    throw new ErroHttp(400, "Ação inválida.");
  });
}

/** Avisa o anfitrião por e-mail. O banner do painel aparece de qualquer forma. */
async function avisarAnfitriao(
  evento: { anfitriaoId?: unknown; anfitrioes?: unknown; titulo?: unknown; slug?: unknown },
  expiraEm: Date
) {
  try {
    const conta = await Usuario.findById(String(evento.anfitriaoId)).select("nome email").lean();
    if (!conta?.email) return;

    const titulo =
      listarNomes(((evento.anfitrioes ?? []) as unknown[]).map(String)) ||
      String(evento.titulo ?? "sua festa");

    await enviarEmail({
      para: String(conta.email),
      assunto: "Seu convite está no ar 🎉",
      texto: avisoConvitePublicado({
        nome: String(conta.nome ?? ""),
        titulo,
        url: `${urlDoSite()}/${String(evento.slug)}`,
        validade: textoValidade(expiraEm),
      }),
    });
  } catch (erro) {
    // Aviso que falha não pode derrubar a publicação.
    console.error("Aviso de publicação:", erro);
  }
}

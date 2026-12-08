// Pedido de publicação do anfitrião: abrir e cancelar.
//
// Publicar é pago por evento (ver lib/publicacao.ts). Esta rota só ABRE o
// pedido e devolve como pagar — quem confirma é o admin, em /admin/pedidos.
// Nenhum valor vem do navegador: o preço sai do plano do tipo de festa.
import { NextResponse } from "next/server";
import { provedorCobranca } from "@/lib/cobranca";
import { conectar } from "@/lib/db";
import { ErroHttp } from "@/lib/erro";
import { contaMpDoEvento } from "@/lib/evento";
import { executar, exigirEvento } from "@/lib/painel";
import { urlDoSite } from "@/lib/site";
import { listarNomes } from "@/lib/formato";
import { ehTipoEvento } from "@/lib/tiposEvento";
import { mensagemComprovante, planoDaFesta } from "@/lib/publicacao";
import { normalizarTelefone } from "@/lib/telefone";
import { pendenciasParaPublicar } from "@/lib/validacaoEvento";
import Evento from "@/models/Evento";
import Usuario from "@/models/Usuario";

type Contexto = { params: { id: string } };

export async function POST(req: Request, { params }: Contexto) {
  return executar(async () => {
    const { usuario, evento } = await exigirEvento(params.id);
    const corpo = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const acao = String(corpo.acao ?? "solicitar");

    if (acao === "cancelar") {
      await provedorCobranca.cancelarPedido(evento);
      return NextResponse.json({ ok: true, status: "rascunho" });
    }

    if (acao !== "solicitar") throw new ErroHttp(400, "Ação inválida.");

    const faltando = pendenciasParaPublicar(evento, await contaMpDoEvento(evento));
    if (faltando.length)
      throw new ErroHttp(400, `Antes de publicar, preencha: ${faltando.join(", ")}.`);

    // O WhatsApp do anfitrião é como a Azuos fala sobre o pagamento.
    await conectar();
    const conta = await Usuario.findById(usuario.id).select("telefone");
    const telefone = normalizarTelefone(corpo.telefone ?? conta?.telefone ?? "", true);
    if (conta && conta.telefone !== telefone) {
      conta.telefone = telefone;
      await conta.save();
    }

    // Limite de festas no ar: só vale para publicação sem custo. Publicação
    // paga é por evento — quem paga duas festas pode ter as duas no ar.
    const plano = await planoDaFesta(evento.tipo);
    if (plano.preco === 0 && plano.limites.eventosAtivos !== null) {
      const noAr = await Evento.countDocuments({
        anfitriaoId: usuario.id,
        publicado: true,
        _id: { $ne: evento._id },
      });
      if (noAr >= plano.limites.eventosAtivos)
        throw new ErroHttp(
          403,
          plano.limites.eventosAtivos === 1
            ? "O plano grátis deixa uma festa publicada por vez."
            : `O plano grátis deixa ${plano.limites.eventosAtivos} festas publicadas por vez.`
        );
    }

    const pedido = await provedorCobranca.abrirPedido(evento, usuario.id);

    // A mensagem do comprovante é montada aqui porque lib/publicacao toca o
    // banco — o componente do painel só recebe o texto pronto.
    const tipo = ehTipoEvento(evento.tipo) ? evento.tipo : "festa";
    const titulo = listarNomes((evento.anfitrioes ?? []).filter(Boolean)) || String(evento.titulo || "Festa");

    return NextResponse.json({
      ok: true,
      status: evento.statusPublicacao,
      codigoPedido: pedido.codigoPedido,
      valor: pedido.valor,
      plano: pedido.plano.nome,
      pix: pedido.pixCopiaECola,
      mensagem: mensagemComprovante({
        codigoPedido: pedido.codigoPedido,
        titulo,
        tipo,
        plano: pedido.plano.nome,
        valor: pedido.valor,
        url: `${urlDoSite()}/${evento.slug}`,
      }),
    });
  });
}

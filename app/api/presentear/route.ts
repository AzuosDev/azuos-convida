// O convidado escolheu um presente e uma forma de pagar.
//
// Esta rota é o único lugar que resolve VALOR e COTA — o navegador manda só o
// que o convidado escolheu (presente, nome, recado, método). O registro nasce
// aqui, com status "informado", porque o txid do Pix é o id curto dele: é esse
// código que o anfitrião procura no extrato ao conferir.
//
// Não há gateway nesta fase: o dinheiro vai direto para o Pix do anfitrião ou
// para o link de cartão dele. A Azuos não sabe se entrou — quem confirma é o
// anfitrião, na aba Recebidos.
import { isValidObjectId } from "mongoose";
import { NextResponse } from "next/server";
import { provedorDoEvento } from "@/lib/cartao";
import { conectar } from "@/lib/db";
import { ErroHttp } from "@/lib/erro";
import { buscarEventoPublicado } from "@/lib/evento";
import { limitarPorIp } from "@/lib/limiteTaxa";
import {
  cotasDoPresente,
  pixDoPresente,
  registrarPagamento,
  valorFinal,
} from "@/lib/pagamentos";
import { configRecebimento, LIVRE, pixAtivo, VALOR_MAXIMO } from "@/lib/recebimento";
import { urlDoSite } from "@/lib/site";
import Evento from "@/models/Evento";
import Presente from "@/models/Presente";
import type { MetodoPagamento } from "@/models/Pagamento";

function responder(erro: unknown) {
  if (erro instanceof ErroHttp)
    return NextResponse.json({ erro: erro.message }, { status: erro.status });
  console.error("Presentear:", erro);
  return NextResponse.json({ erro: "Erro inesperado. Tente de novo." }, { status: 500 });
}

export async function POST(req: Request) {
  try {
    // Um presente a cada poucos segundos por IP: evita repetição acidental e
    // o script bobo que tentaria esgotar as cotas.
    limitarPorIp(req, "presentear", { maximo: 8, segundos: 60 });

    const corpo = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const slug = String(corpo.slug ?? "").trim().toLowerCase();
    const presenteId = String(corpo.presenteId ?? "").trim();
    const convidadoNome = String(corpo.nome ?? "").trim().slice(0, 80);
    const recado = String(corpo.recado ?? "").trim().slice(0, 240);
    const metodo: MetodoPagamento = corpo.metodo === "cartao" ? "cartao" : "pix";

    if (convidadoNome.length < 2) throw new ErroHttp(400, "Informe seu nome.");

    const evento = await buscarEventoPublicado(slug);
    if (!evento) throw new ErroHttp(404, "Convite não encontrado.");

    // A configuração de recebimento não vai para o navegador: a chave Pix só
    // existe dentro do BR Code montado aqui.
    await conectar();
    const docEvento = await Evento.findById(evento.id).select("pix cartao").lean();
    const config = configRecebimento((docEvento ?? {}) as Record<string, any>);

    if (metodo === "pix" && !pixAtivo(config))
      throw new ErroHttp(400, "Este convite não está recebendo por Pix.");

    const provedor = metodo === "cartao" ? provedorDoEvento(config.cartao) : null;
    if (metodo === "cartao" && !provedor?.configurado(config.cartao))
      throw new ErroHttp(400, "Este convite não está recebendo por cartão.");

    // ------------------- valor e cota, sempre no servidor -------------------
    let presenteNome: string;
    let valorBase: number;
    let idPresente: string | null = null;

    if (presenteId === LIVRE) {
      if (!evento.valorLivre.ativo) throw new ErroHttp(400, "Este convite não aceita valor livre.");
      valorBase = Math.round(Number(corpo.valorLivre) * 100) / 100;
      if (!Number.isFinite(valorBase) || valorBase < evento.valorLivre.minimo || valorBase > VALOR_MAXIMO)
        throw new ErroHttp(400, "Valor inválido.");
      presenteNome = "Presente com valor livre";
    } else {
      if (!isValidObjectId(presenteId)) throw new ErroHttp(404, "Presente não encontrado.");

      const presente = await Presente.findOne({
        _id: presenteId,
        eventoId: evento.id,
        ativo: true,
      }).lean();
      if (!presente) throw new ErroHttp(404, "Presente não encontrado.");

      // Cota: conta tudo que não foi cancelado, inclusive o que só foi informado.
      // Dois convidados simultâneos podem passar os dois pela última cota —
      // sem transação a contagem não é atômica. Fica assim de propósito: a
      // contagem tem uma só fonte de verdade (os próprios registros, que
      // cancelar devolve na hora) e, como nada é cobrado aqui, no pior caso o
      // anfitrião cancela um presente a mais na aba Recebidos.
      const cotas = presente.cotas == null ? null : Number(presente.cotas);
      if (cotas !== null && (await cotasDoPresente(presenteId)) >= cotas)
        throw new ErroHttp(409, "As cotas deste presente já acabaram. Escolha outro, por favor.");

      idPresente = presenteId;
      presenteNome = String(presente.nome);
      valorBase = Number(presente.valor);
    }

    const valor = valorFinal(valorBase, evento.acrescimoPercentual, metodo, config.cartao);

    const pagamento = await registrarPagamento({
      eventoId: evento.id,
      presenteId: idPresente,
      presenteNome,
      convidadoNome,
      recado,
      valor,
      metodo,
    });

    const { id, txid } = pagamento;

    if (metodo === "pix") {
      return NextResponse.json({
        id,
        txid,
        valor,
        metodo,
        pix: pixDoPresente(config, valor, txid),
        nomeRecebedor: config.pix.nomeRecebedor,
        presenteNome,
      });
    }

    const destino = await provedor!.urlDePagamento(config.cartao, {
      pagamentoId: id,
      txid,
      valor,
      presenteNome,
      convidadoNome,
      urlRetorno: `${urlDoSite()}/${evento.slug}/obrigado?p=${id}`,
    });

    return NextResponse.json({
      id,
      txid,
      valor,
      metodo,
      presenteNome,
      cartao: destino,
    });
  } catch (erro) {
    return responder(erro);
  }
}

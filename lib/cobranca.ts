// Cobrança da publicação, atrás de uma interface.
//
// Hoje existe um provedor só, o "manual": o anfitrião paga no Pix da Azuos,
// manda o comprovante no WhatsApp e um admin confirma em /admin/pedidos.
// Quando o Mercado Pago entrar, basta um segundo provedor que implemente
// `ProvedorCobranca` — `abrirPedido` devolve a URL do checkout em vez do Pix e
// o webhook chama `confirmarPagamento`. Nada do fluxo (status do evento,
// validade, registro em Cobranca e LogAdmin) muda de lugar.
import type { HydratedDocument } from "mongoose";
import { conectar } from "./db";
import { lerConfigGeral, type ConfigGeralView } from "./configGeral";
import { ErroHttp } from "./erro";
import { gerarPixCopiaECola } from "./pix";
import {
  calcularExpiraEm,
  gerarCodigoPedido,
  planoDaFesta,
  sincronizarEspelho,
  situacaoDoEvento,
} from "./publicacao";
import type { PlanoView } from "./planos";
import Cobranca, { type FormaPagamento } from "@/models/Cobranca";
import type { EventoDoc } from "@/models/Evento";

/** Documento Mongoose de um evento (com os métodos save/set). */
export type DocumentoEvento = HydratedDocument<EventoDoc>;

export type PedidoAberto = {
  codigoPedido: string;
  plano: PlanoView;
  valor: number;
  /** "aguardando" no fluxo pago; "pago" quando o plano do tipo é grátis */
  status: "aguardando" | "pago";
  /** BR Code do Pix da Azuos, vazio quando não há cobrança ou chave Pix */
  pixCopiaECola: string;
};

export type ProvedorCobranca = {
  readonly modo: "manual" | "mercadopago";

  /** O anfitrião pediu para publicar: abre o pedido e devolve como pagar. */
  abrirPedido(evento: DocumentoEvento, usuarioId: string): Promise<PedidoAberto>;

  /** O anfitrião desistiu: o evento volta a ser rascunho e pode ser editado. */
  cancelarPedido(evento: DocumentoEvento): Promise<void>;

  /** Pagamento confirmado (hoje pelo admin): o convite entra no ar. */
  confirmarPagamento(
    evento: DocumentoEvento,
    dados: { forma: FormaPagamento; observacao?: string; confirmadoPor?: string }
  ): Promise<{ expiraEm: Date }>;

  /** Pedido recusado ou abandonado: volta a rascunho, sem publicar. */
  recusarPedido(
    evento: DocumentoEvento,
    dados: { observacao?: string; confirmadoPor?: string }
  ): Promise<void>;
};

/** Pix de um pedido já aberto — a tela do anfitrião redesenha o QR com isto. */
export function pixDoPedido(
  config: ConfigGeralView,
  valor: number,
  codigoPedido: string
) {
  if (!config.chavePixAzuos || valor <= 0) return "";
  return gerarPixCopiaECola({
    chave: config.chavePixAzuos,
    nomeRecebedor: config.nomeRecebedor,
    cidade: config.cidade,
    valor,
    txid: codigoPedido,
  });
}

/** Grava a cobrança do pedido (uma por pedido aberto). */
async function abrirCobranca(
  evento: DocumentoEvento,
  usuarioId: string,
  plano: PlanoView,
  valor: number,
  codigoPedido: string,
  jaPago: boolean
) {
  await Cobranca.create({
    eventoId: String(evento._id),
    usuarioId,
    codigoPedido,
    plano: plano.chave,
    planoNome: plano.nome,
    valor,
    status: jaPago ? "pago" : "aguardando",
    forma: jaPago ? "gratuito" : null,
    provedor: provedorManual.modo,
    solicitadoEm: new Date(),
    confirmadoEm: jaPago ? new Date() : null,
  });
}

/** Última cobrança aberta do evento, se houver. */
async function cobrancaAberta(evento: DocumentoEvento) {
  await conectar();
  return Cobranca.findOne({ eventoId: evento._id, status: "aguardando" }).sort({
    solicitadoEm: -1,
  });
}

export const provedorManual: ProvedorCobranca = {
  modo: "manual",

  async abrirPedido(evento, usuarioId) {
    const situacao = situacaoDoEvento(evento);
    if (situacao === "publicado")
      throw new ErroHttp(400, "Este convite já está publicado.");
    if (evento.bloqueado)
      throw new ErroHttp(
        403,
        "Esta festa foi bloqueada pela Azuos. Fale com o suporte para voltar com o convite."
      );

    const [config, plano] = await Promise.all([
      lerConfigGeral(),
      planoDaFesta(evento.tipo),
    ]);

    // Sem preço definido no banco não há o que cobrar nem o que dar de graça:
    // a publicação espera a Azuos decidir o valor em /admin/planos.
    if (plano.preco === null)
      throw new ErroHttp(
        409,
        `O preço para publicar uma festa do plano ${plano.nome} ainda não foi definido. Fale com a Azuos no WhatsApp.`
      );

    // Pedido já aberto: devolve o mesmo código, sem cobrar duas vezes.
    const emAberto = situacao === "aguardando_pagamento" && evento.codigoPedido;
    const codigoPedido = emAberto ? String(evento.codigoPedido) : await gerarCodigoPedido();
    const valor = plano.preco;
    const semCusto = valor <= 0;

    if (!emAberto) {
      evento.statusPublicacao = semCusto ? "publicado" : "aguardando_pagamento";
      evento.planoContratado = plano.chave;
      evento.valor = valor;
      evento.codigoPedido = codigoPedido;
      evento.solicitadoEm = new Date();

      if (semCusto) {
        evento.publicadoEm = new Date();
        evento.expiraEm = calcularExpiraEm(evento.data, config.diasAposEvento);
        evento.formaPagamento = "gratuito";
      }

      sincronizarEspelho(evento);
      await evento.save();
      await abrirCobranca(evento, usuarioId, plano, valor, codigoPedido, semCusto);
    }

    return {
      codigoPedido,
      plano,
      valor,
      status: semCusto ? "pago" : "aguardando",
      pixCopiaECola: pixDoPedido(config, valor, codigoPedido),
    };
  },

  async cancelarPedido(evento) {
    if (situacaoDoEvento(evento) !== "aguardando_pagamento")
      throw new ErroHttp(400, "Não existe pedido de publicação em aberto.");

    const cobranca = await cobrancaAberta(evento);
    if (cobranca) {
      cobranca.status = "cancelada";
      cobranca.canceladoEm = new Date();
      cobranca.observacao = "Cancelado pelo anfitrião.";
      await cobranca.save();
    }

    evento.statusPublicacao = "rascunho";
    evento.codigoPedido = "";
    evento.solicitadoEm = null;
    sincronizarEspelho(evento);
    await evento.save();
  },

  async confirmarPagamento(evento, { forma, observacao = "", confirmadoPor = "" }) {
    if (evento.bloqueado)
      throw new ErroHttp(400, "Desbloqueie a festa antes de publicar.");

    const config = await lerConfigGeral();
    const expiraEm = calcularExpiraEm(evento.data, config.diasAposEvento);

    const cobranca = await cobrancaAberta(evento);
    if (cobranca) {
      cobranca.status = "pago";
      cobranca.forma = forma;
      cobranca.confirmadoEm = new Date();
      cobranca.confirmadoPor = confirmadoPor;
      if (observacao) cobranca.observacao = observacao;
      await cobranca.save();
    } else {
      // Cortesia direta (cliente piloto): não houve pedido, mas a receita
      // precisa existir no histórico — com valor 0 e forma "cortesia".
      const plano = await planoDaFesta(evento.tipo);
      await Cobranca.create({
        eventoId: String(evento._id),
        usuarioId: String(evento.anfitriaoId ?? ""),
        codigoPedido: String(evento.codigoPedido || "") || "AZ-CORTESIA",
        plano: plano.chave,
        planoNome: plano.nome,
        valor: forma === "cortesia" ? 0 : Number(evento.valor ?? plano.preco ?? 0),
        status: "pago",
        forma,
        provedor: this.modo,
        solicitadoEm: new Date(),
        confirmadoEm: new Date(),
        confirmadoPor,
        observacao,
      });
    }

    evento.statusPublicacao = "publicado";
    evento.publicadoEm = new Date();
    evento.expiraEm = expiraEm;
    evento.formaPagamento = forma;
    if (observacao) evento.observacaoAdmin = observacao;
    if (!evento.planoContratado) {
      const plano = await planoDaFesta(evento.tipo);
      evento.planoContratado = plano.chave;
      if (forma === "cortesia") evento.valor = 0;
    }
    sincronizarEspelho(evento);
    await evento.save();

    return { expiraEm };
  },

  async recusarPedido(evento, { observacao = "", confirmadoPor = "" }) {
    const cobranca = await cobrancaAberta(evento);
    if (cobranca) {
      cobranca.status = "cancelada";
      cobranca.canceladoEm = new Date();
      cobranca.confirmadoPor = confirmadoPor;
      cobranca.observacao = observacao || "Recusado pela Azuos.";
      await cobranca.save();
    }

    evento.statusPublicacao = "rascunho";
    evento.codigoPedido = "";
    evento.solicitadoEm = null;
    if (observacao) evento.observacaoAdmin = observacao;
    sincronizarEspelho(evento);
    await evento.save();
  },
};

/** Provedor em uso. Trocar aqui quando o Mercado Pago entrar. */
export const provedorCobranca: ProvedorCobranca = provedorManual;

// Leitura dos eventos publicados para as páginas públicas do convite.
import { isValidObjectId } from "mongoose";
import { cache } from "react";
import { cartaoAtivo } from "./cartao";
import { contaMpConectada } from "./contaMercadoPago";
import { conectar } from "./db";
import { cotasReservadas } from "./pagamentos";
import { sincronizarPresenteMp } from "./pagamentoMercadoPago";
import { configRecebimento, pixAtivo } from "./recebimento";
import { montarRsvpView } from "./rsvp";
import { conviteNoAr, situacaoDoEvento } from "./publicacao";
import Evento from "@/models/Evento";
import Pagamento from "@/models/Pagamento";
import Presente from "@/models/Presente";
import type {
  EventoView,
  GrupoFamiliaView,
  LocalView,
  PagamentoView,
  PresenteView,
  RecebimentoView,
} from "./tipos";
import { chamadaDoTipo, ehTipoEvento, TIPOS, type TipoEvento } from "./tiposEvento";
import {
  dataCurta,
  dataExibicao,
  diaDaSemana,
  horaExibicao,
  listarNomes,
  valorComAcrescimo,
} from "./formato";

function local(valor: { nome?: string; mapa?: string } | null | undefined): LocalView | null {
  const nome = valor?.nome?.trim();
  if (!nome) return null;
  return { nome, mapa: valor?.mapa?.trim() || "" };
}

function grupo(
  valor: { titulo?: string; nomes?: string[] } | null | undefined
): GrupoFamiliaView | null {
  const nomes = (valor?.nomes ?? []).map((n) => String(n).trim()).filter(Boolean);
  if (!nomes.length) return null;
  return { titulo: valor?.titulo?.trim() || "", nomes };
}

/**
 * A conta Mercado Pago do anfitrião está conectada?
 *
 * Só vai ao banco quando o evento escolheu o modo "mercadopago": o convite que
 * recebe por Pix (a maioria) não paga por essa consulta.
 */
export async function contaMpDoEvento(doc: Record<string, any>): Promise<boolean> {
  if (configRecebimento(doc).cartao.modo !== "mercadopago") return false;
  return contaMpConectada(String(doc?.anfitriaoId ?? ""));
}

/** O que o convite mostra sobre o recebimento. A chave Pix fica no servidor. */
export function montarRecebimentoView(
  doc: Record<string, any>,
  contaMpConectada = false
): RecebimentoView {
  const config = configRecebimento(doc);
  if (contaMpConectada) config.cartao.contaConectada = true;
  const ativo = cartaoAtivo(config.cartao);
  return {
    pixAtivo: pixAtivo(config),
    nomeRecebedor: config.pix.nomeRecebedor,
    cartao: {
      ativo,
      modo: config.cartao.modo,
      // Link fixo do anfitrião: quem digita o valor é o convidado, lá. No
      // Checkout Pro o valor já vai fechado na cobrança.
      valorAberto: ativo && config.cartao.modo === "link",
      repassarTaxa: config.cartao.repassarTaxa,
      taxaPercentual: config.cartao.taxaPercentual,
    },
  };
}

/** Converte o documento do Mongo no formato simples que os temas consomem.
 *  `contaMpConectada` vem de `contaMpDoEvento()` — é o que decide se o botão
 *  de cartão do modo "mercadopago" aparece. */
export function montarEventoView(
  doc: Record<string, any>,
  contaMpConectada = false
): EventoView {
  const tipo: TipoEvento = ehTipoEvento(doc.tipo) ? doc.tipo : "festa";
  const anfitrioes = (doc.anfitrioes ?? []).map((n: unknown) => String(n).trim()).filter(Boolean);
  const nomesAnfitrioes = listarNomes(anfitrioes);
  const data = doc.data ? new Date(doc.data) : null;

  const whatsapp = String(doc.whatsappRsvp ?? "").replace(/\D/g, "");
  const mensagem = String(doc.mensagemRsvp ?? "").trim();

  return {
    id: String(doc._id),
    slug: String(doc.slug),
    tipo,
    tema: String(doc.tema || "classico-rosa"),
    titulo: String(doc.titulo || "").trim() || `${TIPOS[tipo].rotulo} ${nomesAnfitrioes}`.trim(),
    anfitrioes,
    nomesAnfitrioes,
    iniciais: String(doc.iniciais ?? "").trim(),
    chamada: chamadaDoTipo(tipo, anfitrioes.length),
    data: data
      ? {
          exibicao: dataExibicao(data),
          diaSemana: diaDaSemana(data),
          hora: horaExibicao(data),
          curta: dataCurta(data),
          iso: data.toISOString(),
        }
      : null,
    idade: doc.idade == null ? null : Number(doc.idade),
    homenageado: String(doc.homenageado ?? "").trim(),
    instituicao: String(doc.instituicao ?? "").trim(),
    localPrincipal: local(doc.localPrincipal),
    localSecundario: local(doc.localSecundario),
    rsvpWhatsapp: whatsapp
      ? `https://wa.me/${whatsapp}${mensagem ? `?text=${encodeURIComponent(mensagem)}` : ""}`
      : null,
    rsvp: montarRsvpView(doc, Boolean(whatsapp)),
    versiculo: String(doc.versiculo ?? "").trim(),
    versiculoRef: String(doc.versiculoRef ?? "").trim(),
    bencao: String(doc.bencao ?? "").trim(),
    familia: {
      grupo1: grupo(doc.familia?.grupo1),
      grupo2: grupo(doc.familia?.grupo2),
    },
    fotos: {
      topo: String(doc.fotos?.topo ?? ""),
      meio: String(doc.fotos?.meio ?? ""),
      final: String(doc.fotos?.final ?? ""),
    },
    acrescimoPercentual: Number(doc.acrescimoPercentual ?? 0),
    valorLivre: {
      ativo: Boolean(doc.valorLivre?.ativo),
      minimo: Number(doc.valorLivre?.minimo ?? 30),
    },
    recebimento: montarRecebimentoView(doc, contaMpConectada),
    whatsappAnfitriao: whatsapp,
  };
}

export function montarPresenteView(
  doc: Record<string, any>,
  acrescimoPercentual: number,
  cotasTomadas = 0
): PresenteView {
  const valor = Number(doc.valor);
  const cotas = doc.cotas == null ? null : Number(doc.cotas);
  const cotasRestantes = cotas == null ? null : Math.max(0, cotas - cotasTomadas);
  return {
    id: String(doc._id),
    nome: String(doc.nome),
    valor,
    valorExibido: valorComAcrescimo(valor, acrescimoPercentual),
    imagem: String(doc.imagem ?? ""),
    cotas,
    cotasRestantes,
    esgotado: cotasRestantes !== null && cotasRestantes <= 0,
  };
}

/** Busca o evento pelo slug. Retorna null se não existir, se ainda não foi
 *  publicado (publicar é pago — ver lib/publicacao.ts) ou se a validade venceu.
 *  Em cache por requisição: o layout e a página do convite leem o mesmo evento
 *  sem bater duas vezes no banco. */
export const buscarEventoPublicado = cache(
  async (slug: string): Promise<EventoView | null> => {
    await conectar();
    // `bloqueado` entra na consulta: evento bloqueado pelo admin sai do ar.
    const doc = await Evento.findOne({
      slug: String(slug).toLowerCase(),
      bloqueado: { $ne: true },
    }).lean();
    if (!doc || !conviteNoAr(doc as Record<string, any>)) return null;
    const registro = doc as Record<string, any>;
    return montarEventoView(registro, await contaMpDoEvento(registro));
  }
);

/**
 * Por que o convite não abriu: o endereço nunca existiu, ainda não foi
 * publicado ou já saiu do ar. Alimenta a página de aviso, que não mostra
 * nenhum dado do evento.
 */
export const situacaoDoConvite = cache(
  async (slug: string): Promise<"inexistente" | "indisponivel" | "expirado"> => {
    await conectar();
    const doc = await Evento.findOne({ slug: String(slug).toLowerCase() })
      .select("statusPublicacao publicado bloqueado expiraEm")
      .lean();
    if (!doc) return "inexistente";
    return situacaoDoEvento(doc as Record<string, any>) === "expirado"
      ? "expirado"
      : "indisponivel";
  }
);

/** Presentes ativos do evento, já na ordem definida pelo anfitrião e com as
 *  cotas que ainda sobraram (ver lib/pagamentos.ts). */
export async function buscarPresentes(
  eventoId: string,
  acrescimoPercentual: number
): Promise<PresenteView[]> {
  await conectar();
  const [docs, tomadas] = await Promise.all([
    Presente.find({ eventoId, ativo: true }).sort({ ordem: 1, createdAt: 1 }).lean(),
    cotasReservadas(eventoId),
  ]);
  return docs.map((d) =>
    montarPresenteView(
      d as Record<string, any>,
      acrescimoPercentual,
      tomadas.get(String(d._id)) ?? 0
    )
  );
}

/**
 * Presente registrado nesta visita, para a página de obrigado.
 * Sempre amarrado ao evento do link: um id de outro evento não abre nada.
 *
 * Antes de ler, a cobrança do Mercado Pago que ainda está pendente é posta em
 * dia: normalmente o webhook já resolveu, mas se a notificação atrasou é aqui
 * que o convidado vê "confirmado" em vez de ficar esperando.
 */
export async function buscarPagamentoDoConvidado(
  eventoId: string,
  id: string | undefined
): Promise<PagamentoView | null> {
  if (!id || !isValidObjectId(id)) return null;
  await sincronizarPresenteMp(id);
  await conectar();
  const doc = await Pagamento.findOne({ _id: id, eventoId }).lean();
  if (!doc) return null;
  return {
    id: String(doc._id),
    presenteNome: String(doc.presenteNome ?? "") || "Presente com valor livre",
    valor: Number(doc.valor ?? 0),
    metodo: doc.metodo === "cartao" ? "cartao" : "pix",
    txid: String(doc.txid ?? ""),
    convidadoNome: String(doc.convidadoNome ?? ""),
    recado: String(doc.recado ?? ""),
    // Status de verdade: no Mercado Pago é o webhook que o atualiza, então a
    // página de obrigado mostra "confirmado" sem ninguém mexer na mão.
    status: (doc.status ?? "informado") as PagamentoView["status"],
    origem: (doc.origem ?? "direto") as PagamentoView["origem"],
  };
}

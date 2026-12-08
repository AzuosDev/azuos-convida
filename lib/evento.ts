// Leitura dos eventos publicados para as páginas públicas do convite.
import { cache } from "react";
import { conectar } from "./db";
import { conviteNoAr, situacaoDoEvento } from "./publicacao";
import Evento from "@/models/Evento";
import Presente from "@/models/Presente";
import type { EventoView, GrupoFamiliaView, LocalView, PresenteView } from "./tipos";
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

/** Converte o documento do Mongo no formato simples que os temas consomem. */
export function montarEventoView(doc: Record<string, any>): EventoView {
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
  };
}

export function montarPresenteView(
  doc: Record<string, any>,
  acrescimoPercentual: number
): PresenteView {
  const valor = Number(doc.valor);
  return {
    id: String(doc._id),
    nome: String(doc.nome),
    valor,
    valorExibido: valorComAcrescimo(valor, acrescimoPercentual),
    imagem: String(doc.imagem ?? ""),
    cotas: doc.cotas == null ? null : Number(doc.cotas),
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
    return montarEventoView(doc as Record<string, any>);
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

/** Presentes ativos do evento, já na ordem definida pelo anfitrião. */
export async function buscarPresentes(
  eventoId: string,
  acrescimoPercentual: number
): Promise<PresenteView[]> {
  await conectar();
  const docs = await Presente.find({ eventoId, ativo: true }).sort({ ordem: 1, createdAt: 1 }).lean();
  return docs.map((d) => montarPresenteView(d as Record<string, any>, acrescimoPercentual));
}

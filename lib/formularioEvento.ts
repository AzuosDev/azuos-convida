// Ponte entre o documento do Mongo e o formulário do painel.
import { dataParaFormulario } from "./formato";
import { configRecebimento } from "./recebimento";
import { configRsvp, prazoParaFormulario } from "./rsvp";
import type { FormularioEvento, FormularioRecebimento, GrupoFamiliaForm } from "./tipos";
import { TIPOS, type TipoEvento } from "./tiposEvento";

const grupo = (valor: any): GrupoFamiliaForm => ({
  titulo: String(valor?.titulo ?? ""),
  nomes: (valor?.nomes ?? []).map((n: unknown) => String(n)),
});

/** Formulário em branco para um tipo de evento (usado no assistente). */
export function formularioVazio(tipo: TipoEvento): FormularioEvento {
  const definicao = TIPOS[tipo];
  return {
    tipo,
    titulo: "",
    anfitrioes: [""],
    iniciais: "",
    data: "",
    idade: "",
    homenageado: "",
    instituicao: "",
    localPrincipal: { nome: "", mapa: "" },
    localSecundario: { nome: "", mapa: "" },
    modoRsvp: "ambos",
    rsvpPrazo: "",
    whatsappRsvp: "",
    mensagemRsvp: "",
    versiculo: "",
    versiculoRef: "",
    bencao: "",
    familia: {
      grupo1: { titulo: definicao.rotulosFamilia[0], nomes: [] },
      grupo2: { titulo: definicao.rotulosFamilia[1], nomes: [] },
    },
    fotos: { topo: "", meio: "", final: "" },
    acrescimoPercentual: 0,
    valorLivre: { ativo: true, minimo: 30 },
  };
}

/** Converte o documento do evento no estado do formulário. */
export function formularioDoEvento(doc: Record<string, any>, tipo: TipoEvento): FormularioEvento {
  const anfitrioes = (doc.anfitrioes ?? []).map((n: unknown) => String(n));
  return {
    tipo,
    titulo: String(doc.titulo ?? ""),
    anfitrioes: anfitrioes.length ? anfitrioes : [""],
    iniciais: String(doc.iniciais ?? ""),
    data: dataParaFormulario(doc.data),
    idade: doc.idade == null ? "" : String(doc.idade),
    homenageado: String(doc.homenageado ?? ""),
    instituicao: String(doc.instituicao ?? ""),
    localPrincipal: {
      nome: String(doc.localPrincipal?.nome ?? ""),
      mapa: String(doc.localPrincipal?.mapa ?? ""),
    },
    localSecundario: {
      nome: String(doc.localSecundario?.nome ?? ""),
      mapa: String(doc.localSecundario?.mapa ?? ""),
    },
    modoRsvp: configRsvp(doc).modo,
    rsvpPrazo: prazoParaFormulario(doc.rsvpPrazo),
    whatsappRsvp: String(doc.whatsappRsvp ?? ""),
    mensagemRsvp: String(doc.mensagemRsvp ?? ""),
    versiculo: String(doc.versiculo ?? ""),
    versiculoRef: String(doc.versiculoRef ?? ""),
    bencao: String(doc.bencao ?? ""),
    familia: { grupo1: grupo(doc.familia?.grupo1), grupo2: grupo(doc.familia?.grupo2) },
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

/** Estado inicial da aba Recebimento. */
export function recebimentoDoEvento(doc: Record<string, any>): FormularioRecebimento {
  const { pix, cartao } = configRecebimento(doc);
  return {
    pix: {
      chave: pix.chave,
      tipoChave: pix.tipoChave,
      nomeRecebedor: pix.nomeRecebedor,
      cidade: pix.cidade,
    },
    cartao: {
      modo: cartao.modo,
      link: cartao.link,
      repassarTaxa: cartao.repassarTaxa,
      taxaPercentual: cartao.taxaPercentual,
    },
  };
}

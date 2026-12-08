// Formatos "prontos para a tela" entregues aos temas.
// Os temas nunca falam com o Mongoose: recebem objetos simples já formatados.
import type { StatusPublicacao } from "@/models/Evento";
import type { TipoEvento } from "./tiposEvento";

export type LocalView = { nome: string; mapa: string };

export type GrupoFamiliaView = { titulo: string; nomes: string[] };

export type DataView = {
  /** "22 | 10 | 2026" */
  exibicao: string;
  /** "Quinta-feira" */
  diaSemana: string;
  /** "19" ou "19h30" */
  hora: string;
  /** "22/10/2026" */
  curta: string;
  iso: string;
};

export type EventoView = {
  id: string;
  slug: string;
  tipo: TipoEvento;
  tema: string;
  /** Título usado em metadata (ex: "Casamento Talita e Kel") */
  titulo: string;
  anfitrioes: string[];
  /** "Talita e Kel" */
  nomesAnfitrioes: string;
  iniciais: string;
  /** "Convidam para o seu casamento" */
  chamada: string;
  data: DataView | null;
  /** Aniversário: idade que o aniversariante completa (0 = não informado) */
  idade: number | null;
  /** Chá de bebê: nome do bebê */
  homenageado: string;
  /** Formatura: curso e instituição */
  instituicao: string;
  localPrincipal: LocalView | null;
  localSecundario: LocalView | null;
  /** Link pronto do WhatsApp, ou null se o anfitrião não configurou */
  rsvpWhatsapp: string | null;
  versiculo: string;
  versiculoRef: string;
  bencao: string;
  familia: { grupo1: GrupoFamiliaView | null; grupo2: GrupoFamiliaView | null };
  fotos: { topo: string; meio: string; final: string };
  acrescimoPercentual: number;
  valorLivre: { ativo: boolean; minimo: number };
};

export type PresenteView = {
  id: string;
  nome: string;
  /** Valor cadastrado pelo anfitrião */
  valor: number;
  /** Valor já com o acréscimo do evento — é o que o convidado paga */
  valorExibido: number;
  imagem: string;
  cotas: number | null;
};

// ---------------------------------------------------------------------------
// Formatos usados só no painel do anfitrião.
// ---------------------------------------------------------------------------

export type PresentePainel = {
  id: string;
  nome: string;
  valor: number;
  imagem: string;
  cotas: number | null;
  ativo: boolean;
  ordem: number;
};

export type GrupoFamiliaForm = { titulo: string; nomes: string[] };

/** Estado do formulário de evento (tudo string/boolean, pronto para os inputs). */
export type FormularioEvento = {
  tipo: TipoEvento;
  titulo: string;
  anfitrioes: string[];
  iniciais: string;
  /** "2026-10-22T19:00" (horário de Brasília) */
  data: string;
  idade: string;
  homenageado: string;
  instituicao: string;
  localPrincipal: LocalView;
  localSecundario: LocalView;
  whatsappRsvp: string;
  mensagemRsvp: string;
  versiculo: string;
  versiculoRef: string;
  bencao: string;
  familia: { grupo1: GrupoFamiliaForm; grupo2: GrupoFamiliaForm };
  fotos: { topo: string; meio: string; final: string };
  acrescimoPercentual: number;
  valorLivre: { ativo: boolean; minimo: number };
};

/** Resumo de um evento na lista do painel. */
export type EventoResumo = {
  id: string;
  slug: string;
  tipo: TipoEvento;
  rotuloTipo: string;
  titulo: string;
  nomesAnfitrioes: string;
  publicado: boolean;
  /** Situação da publicação paga (ver lib/publicacao.ts) */
  status: StatusPublicacao;
  /** Rótulo pronto do status: "Rascunho", "Aguardando pagamento"... */
  rotuloStatus: string;
  dataCurta: string;
  /** "9 de maio de 2026", vazio se ainda não tem data */
  dataLonga: string;
  /** "em 152 dias" / "é hoje" / "já passou"; vazio se não tem data */
  contagem: string;
  /** Foto do topo, quando o anfitrião já subiu uma */
  fotoTopo: string;
  totalFotos: number;
  totalPresentes: number;
};

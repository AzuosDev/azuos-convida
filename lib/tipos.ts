// Formatos "prontos para a tela" entregues aos temas.
// Os temas nunca falam com o Mongoose: recebem objetos simples já formatados.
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

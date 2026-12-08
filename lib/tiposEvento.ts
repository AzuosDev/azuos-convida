// Tipos de evento atendidos pelo Azuos Convida.
// A lista alimenta o enum do model Evento, o seletor do painel e os textos do convite.

export const TIPOS_EVENTO = [
  "casamento",
  "aniversario",
  "cha-de-bebe",
  "cha-de-panela",
  "formatura",
  "festa",
] as const;

export type TipoEvento = (typeof TIPOS_EVENTO)[number];

type DefinicaoTipo = {
  rotulo: string;
  /** Frase abaixo dos nomes: [um anfitrião, dois ou mais] */
  chamada: [string, string];
  /** Título padrão da lista de presentes */
  rotuloPresentes: string;
};

export const TIPOS: Record<TipoEvento, DefinicaoTipo> = {
  casamento: {
    rotulo: "Casamento",
    chamada: ["Convida para o seu casamento", "Convidam para o seu casamento"],
    rotuloPresentes: "Lista de Presentes",
  },
  aniversario: {
    rotulo: "Aniversário",
    chamada: ["Convida para o seu aniversário", "Convidam para o aniversário"],
    rotuloPresentes: "Lista de Presentes",
  },
  "cha-de-bebe": {
    rotulo: "Chá de bebê",
    chamada: ["Convida para o chá de bebê", "Convidam para o chá de bebê"],
    rotuloPresentes: "Lista de Presentes",
  },
  "cha-de-panela": {
    rotulo: "Chá de panela",
    chamada: ["Convida para o chá de panela", "Convidam para o chá de panela"],
    rotuloPresentes: "Lista de Presentes",
  },
  formatura: {
    rotulo: "Formatura",
    chamada: ["Convida para a sua formatura", "Convidam para a sua formatura"],
    rotuloPresentes: "Lista de Presentes",
  },
  festa: {
    rotulo: "Festa",
    chamada: ["Convida para a sua festa", "Convidam para a sua festa"],
    rotuloPresentes: "Lista de Presentes",
  },
};

export function ehTipoEvento(valor: unknown): valor is TipoEvento {
  return typeof valor === "string" && (TIPOS_EVENTO as readonly string[]).includes(valor);
}

export function chamadaDoTipo(tipo: TipoEvento, quantidadeAnfitrioes: number) {
  return TIPOS[tipo].chamada[quantidadeAnfitrioes > 1 ? 1 : 0];
}

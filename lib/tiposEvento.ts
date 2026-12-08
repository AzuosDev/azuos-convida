// Tipos de evento atendidos pelo Azuos Convida.
// Este arquivo é a fonte única da verdade: alimenta o enum do model Evento,
// o seletor e os formulários do painel, os textos do convite e as sugestões
// de presentes. Para mudar o que um tipo de evento pede, mude aqui.

export const TIPOS_EVENTO = [
  "casamento",
  "aniversario",
  "cha-de-bebe",
  "cha-de-panela",
  "formatura",
  "festa",
] as const;

export type TipoEvento = (typeof TIPOS_EVENTO)[number];

/** Campos opcionais do evento. Cada tipo declara os que fazem sentido para ele. */
export type CampoExtra =
  | "iniciais"
  | "versiculo"
  | "bencao"
  | "familia"
  | "idade"
  | "homenageado"
  | "instituicao"
  | "localSecundario";

export type SugestaoPresente = { nome: string; valor: number };

type DefinicaoTipo = {
  rotulo: string;
  /** Frase curta do cartão de escolha do assistente. */
  resumo: string;
  /** Exemplo desenhado na miniatura do cartão de escolha (não vai para o convite). */
  exemplo: { topo: string; nome: string; data: string; script: boolean };
  /** Frase abaixo dos nomes: [um anfitrião, dois ou mais] */
  chamada: [string, string];
  /** Título padrão da lista de presentes */
  rotuloPresentes: string;
  /** Rótulo e ajuda do campo de nomes no painel */
  rotuloAnfitrioes: string;
  ajudaAnfitrioes: string;
  /** Quantos nomes o convite exibe em destaque */
  maxAnfitrioes: number;
  /** Campos opcionais que o formulário mostra para este tipo */
  campos: CampoExtra[];
  /** Rótulos dos campos extras, que mudam de nome conforme o tipo */
  rotulos: Partial<Record<CampoExtra, string>>;
  /** Placeholders dos dois grupos de família (só quando `familia` está em campos) */
  rotulosFamilia: [string, string];
  sugestoesPresentes: SugestaoPresente[];
};

export const TIPOS: Record<TipoEvento, DefinicaoTipo> = {
  casamento: {
    rotulo: "Casamento",
    resumo: "Cerimônia, recepção, pais dos noivos e lista de presentes.",
    exemplo: { topo: "Vamos casar", nome: "Talita & Kel", data: "09 mai 2026", script: true },
    chamada: ["Convida para o seu casamento", "Convidam para o seu casamento"],
    rotuloPresentes: "Lista de Presentes",
    rotuloAnfitrioes: "Nomes dos noivos",
    ajudaAnfitrioes: "Um nome por linha. Ex: Talita / Kel",
    maxAnfitrioes: 2,
    campos: ["iniciais", "versiculo", "bencao", "familia", "localSecundario"],
    rotulos: {
      iniciais: "Monograma (iniciais dos noivos)",
      versiculo: "Versículo",
      bencao: "Frase de bênção",
      familia: "Pais dos noivos",
      localSecundario: "Local da recepção",
    },
    rotulosFamilia: ["Pais da noiva", "Pais do noivo"],
    sugestoesPresentes: [
      { nome: "Cota da viagem de lua de mel", valor: 1000 },
      { nome: "Jantar romântico na lua de mel", valor: 250 },
      { nome: "Jogo de panelas", valor: 600 },
      { nome: "Jogo de cama casal", valor: 300 },
      { nome: "Air fryer para o novo lar", valor: 450 },
      { nome: "Geladeira nova", valor: 2500 },
      { nome: "Dia de spa para os noivos", valor: 500 },
      { nome: "Café da manhã especial", valor: 120 },
    ],
  },
  aniversario: {
    rotulo: "Aniversário",
    resumo: "Idade, tema da festa e vaquinha do presente.",
    exemplo: { topo: "Faço 30", nome: "Rafa", data: "Sáb · 21h", script: false },
    chamada: ["Convida para o seu aniversário", "Convidam para o aniversário"],
    rotuloPresentes: "Lista de Presentes",
    rotuloAnfitrioes: "Nome do aniversariante",
    ajudaAnfitrioes: "Como o nome aparece no convite. Ex: Helena",
    maxAnfitrioes: 2,
    campos: ["idade", "localSecundario"],
    rotulos: {
      idade: "Idade que vai completar",
      localSecundario: "Segundo local (opcional)",
    },
    rotulosFamilia: ["Família", "Família"],
    sugestoesPresentes: [
      { nome: "Cota da festa", valor: 100 },
      { nome: "Bolo e doces", valor: 250 },
      { nome: "Decoração da festa", valor: 400 },
      { nome: "Fotógrafo do evento", valor: 600 },
      { nome: "Som e iluminação", valor: 500 },
      { nome: "Presente surpresa", valor: 150 },
      { nome: "Jantar de comemoração", valor: 300 },
    ],
  },
  "cha-de-bebe": {
    rotulo: "Chá de bebê",
    resumo: "Nome do bebê, enxoval e fraldas por tamanho.",
    exemplo: { topo: "Chá de bebê", nome: "Benício", data: "22 mar", script: true },
    chamada: ["Convida para o chá de bebê", "Convidam para o chá de bebê"],
    rotuloPresentes: "Lista do Bebê",
    rotuloAnfitrioes: "Nomes dos papais",
    ajudaAnfitrioes: "Um nome por linha. Ex: Ana / Pedro",
    maxAnfitrioes: 2,
    campos: ["homenageado", "versiculo"],
    rotulos: {
      homenageado: "Nome do bebê",
      versiculo: "Versículo ou frase",
    },
    rotulosFamilia: ["Avós maternos", "Avós paternos"],
    sugestoesPresentes: [
      { nome: "Pacote de fraldas", valor: 90 },
      { nome: "Kit de higiene do bebê", valor: 150 },
      { nome: "Banheira com suporte", valor: 300 },
      { nome: "Carrinho de bebê", valor: 1200 },
      { nome: "Berço", valor: 900 },
      { nome: "Cadeirinha para o carro", valor: 700 },
      { nome: "Enxoval do quarto", valor: 400 },
      { nome: "Mamadeiras e esterilizador", valor: 200 },
    ],
  },
  "cha-de-panela": {
    rotulo: "Chá de panela",
    resumo: "Lista da casa nova, com cota por item.",
    exemplo: { topo: "Chá de panela", nome: "Bia & Léo", data: "05 abr", script: true },
    chamada: ["Convida para o chá de panela", "Convidam para o chá de panela"],
    rotuloPresentes: "Lista da Casa Nova",
    rotuloAnfitrioes: "Nomes dos noivos",
    ajudaAnfitrioes: "Um nome por linha. Ex: Talita / Kel",
    maxAnfitrioes: 2,
    campos: ["iniciais", "bencao"],
    rotulos: {
      iniciais: "Monograma (iniciais do casal)",
      bencao: "Frase de abertura",
    },
    rotulosFamilia: ["Família", "Família"],
    sugestoesPresentes: [
      { nome: "Jogo de panelas", valor: 600 },
      { nome: "Liquidificador", valor: 250 },
      { nome: "Air fryer", valor: 450 },
      { nome: "Jogo de toalhas", valor: 180 },
      { nome: "Jogo de jantar", valor: 350 },
      { nome: "Micro-ondas", valor: 700 },
      { nome: "Kit de utensílios de cozinha", valor: 150 },
      { nome: "Aspirador de pó", valor: 500 },
    ],
  },
  formatura: {
    rotulo: "Formatura",
    resumo: "Curso, instituição, colação e baile.",
    exemplo: { topo: "Formatura", nome: "Enfermagem", data: "Turma 2026", script: false },
    chamada: ["Convida para a sua formatura", "Convidam para a sua formatura"],
    rotuloPresentes: "Lista de Presentes",
    rotuloAnfitrioes: "Nome do formando",
    ajudaAnfitrioes: "Como o nome aparece no convite. Ex: Felipe Souza",
    maxAnfitrioes: 2,
    campos: ["instituicao", "bencao", "localSecundario"],
    rotulos: {
      instituicao: "Curso e instituição",
      bencao: "Frase de abertura",
      localSecundario: "Local da festa (opcional)",
    },
    rotulosFamilia: ["Família", "Família"],
    sugestoesPresentes: [
      { nome: "Cota da festa de formatura", valor: 200 },
      { nome: "Notebook para o trabalho", valor: 3000 },
      { nome: "Curso de especialização", valor: 800 },
      { nome: "Viagem de comemoração", valor: 1500 },
      { nome: "Jantar com a turma", valor: 250 },
      { nome: "Kit profissional", valor: 400 },
    ],
  },
  festa: {
    rotulo: "Festa",
    resumo: "Qualquer comemoração, do jeito que você quiser.",
    exemplo: { topo: "Festa", nome: "Casa 12", data: "Sex · 22h", script: false },
    chamada: ["Convida para a sua festa", "Convidam para a sua festa"],
    rotuloPresentes: "Lista de Presentes",
    rotuloAnfitrioes: "Nome de quem convida",
    ajudaAnfitrioes: "Um nome por linha, até dois nomes.",
    maxAnfitrioes: 2,
    campos: ["localSecundario"],
    rotulos: { localSecundario: "Segundo local (opcional)" },
    rotulosFamilia: ["Família", "Família"],
    sugestoesPresentes: [
      { nome: "Cota da festa", valor: 100 },
      { nome: "Bebidas", valor: 200 },
      { nome: "Comidas e petiscos", valor: 250 },
      { nome: "Som e iluminação", valor: 500 },
      { nome: "Decoração", valor: 300 },
    ],
  },
};

export function ehTipoEvento(valor: unknown): valor is TipoEvento {
  return typeof valor === "string" && (TIPOS_EVENTO as readonly string[]).includes(valor);
}

export function chamadaDoTipo(tipo: TipoEvento, quantidadeAnfitrioes: number) {
  return TIPOS[tipo].chamada[quantidadeAnfitrioes > 1 ? 1 : 0];
}

/** O tipo mostra este campo? Usado pelos formulários do painel e pela validação. */
export function temCampo(tipo: TipoEvento, campo: CampoExtra) {
  return TIPOS[tipo].campos.includes(campo);
}

/** Rótulo do campo extra para o tipo (cai no rótulo genérico se o tipo não definir). */
export function rotuloCampo(tipo: TipoEvento, campo: CampoExtra) {
  return TIPOS[tipo].rotulos[campo] ?? ROTULOS_PADRAO[campo];
}

const ROTULOS_PADRAO: Record<CampoExtra, string> = {
  iniciais: "Monograma (iniciais)",
  versiculo: "Versículo ou frase",
  bencao: "Frase de abertura",
  familia: "Família",
  idade: "Idade",
  homenageado: "Nome do homenageado",
  instituicao: "Instituição",
  localSecundario: "Segundo local",
};

export const listaDeTipos = TIPOS_EVENTO.map((tipo) => ({
  tipo,
  rotulo: TIPOS[tipo].rotulo,
  resumo: TIPOS[tipo].resumo,
  exemplo: TIPOS[tipo].exemplo,
}));

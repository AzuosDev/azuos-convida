// ============================================================
//  ÚNICO ARQUIVO A EDITAR PARA CADA CASAL
// ============================================================

export type Presente = {
  id: string;
  nome: string;
  valor: number; // em reais
  imagem?: string; // ex: "/presentes/jantar.jpg" (opcional)
};

export const evento = {
  noiva: "Talita",
  noivo: "Kel",
  iniciais: "TK",

  versiculo:
    '"Assim, eles já não são dois, mas sim uma só carne. Portanto, o que Deus uniu, ninguém o separe"',
  versiculoRef: "Mateus 19:6",

  bencao: "Com a bênção de Deus e de seus pais",
  paisNoiva: ["Hosana Araújo", "Cleumir Carlos"],
  paisNoivo: ["Socorro", "João Bosco"],

  data: "22 | 10 | 2026",
  diaSemana: "Quinta-feira",
  hora: "19",

  cerimonia: { nome: "Capela São José - Bom Jesus", mapa: "https://maps.app.goo.gl/LwKty6hvNKpCsQPL8" },
  recepcao: { nome: "Santa Rosa Clube", mapa: "https://maps.app.goo.gl/J5v2EJ3KJ4NREP3j7" },

  // Confirmação de presença via WhatsApp (só números, com DDI 55)
  whatsapp: "5588996406673",
  mensagemRsvp:
    "Olá! Quero confirmar presença no casamento da Talita & Kel! 💕 Meu nome e acompanhante(s):",

  // Fotos em /public/fotos (deixe "" para não exibir)
  fotos: {
    topo: "/fotos/foto1.jpg",
    meio: "/fotos/foto2.jpg",
    final: "/fotos/foto3.jpg",
  },

  // Acréscimo (%) sobre o valor para o convidado cobrir a taxa do Mercado Pago. 0 = casal absorve.
  acrescimoPercentual: 0,

  // Permite o convidado digitar um valor livre
  valorLivre: { ativo: true, minimo: 30 },

  presentes: [
    { id: "jantar", nome: "Jantar romântico na lua de mel", valor: 250 },
    { id: "passeio", nome: "Passeio de barco na lua de mel", valor: 350 },
    { id: "airfryer", nome: "Air fryer para o novo lar", valor: 450 },
    { id: "cafe", nome: "Café da manhã especial", valor: 120 },
    { id: "jogo-cama", nome: "Jogo de cama casal", valor: 300 },
    { id: "panelas", nome: "Jogo de panelas", valor: 600 },
    { id: "spa", nome: "Dia de spa para os noivos", valor: 500 },
    { id: "cota-viagem", nome: "Cota da viagem de lua de mel", valor: 1000 },
  ] as Presente[],
};

export const nomesCasal = `${evento.noiva} e ${evento.noivo}`;

export function valorComAcrescimo(valor: number) {
  return Math.round(valor * (1 + evento.acrescimoPercentual / 100) * 100) / 100;
}

export const brl = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

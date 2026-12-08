import { criarTema } from "../base/criarTema";

export const salvia = criarTema({
  slug: "salvia",
  nome: "Sálvia",
  descricao: "Verde-sálvia e traço fino. Leve, para chá de bebê e chá de panela.",
  tiposIndicados: ["cha-de-bebe", "cha-de-panela"],
  paleta: {
    primaria: "#6d8c6a",
    primariaEscura: "#52704f",
    sobrePrimaria: "#fbfdfa",
    fundo: "#fbfdfa",
    fundoPagina: "#dde8dc",
    cena: "linear-gradient(165deg, #eef3ec, #dde8dc)",
    texto: "#2f3b33",
    textoSuave: "#6d7d6d",
    linha: "#d5e3d3",
    suave: "#f0f6ef",
    capa: "linear-gradient(160deg, #e3eee1, #fbfdfa)",
  },
  fontes: {
    corpo: '"Cormorant Garamond", Georgia, serif',
    destaque: '"Great Vibes", cursive',
  },
  estiloNome: "manuscrita",
  ornamento: "folha",
});

export default salvia;

import { criarTema } from "../base/criarTema";

export const cremeSereno = criarTema({
  slug: "creme-sereno",
  nome: "Creme sereno",
  descricao: "Papel creme e tipografia serifada. Sóbrio, bonito sem enfeite.",
  tiposIndicados: ["cha-de-panela", "casamento", "formatura"],
  paleta: {
    primaria: "#a9805f",
    primariaEscura: "#85603f",
    sobrePrimaria: "#fffaf6",
    fundo: "#fffaf6",
    fundoPagina: "#f3e3da",
    cena: "linear-gradient(165deg, #fbf3ee, #f3e3da)",
    texto: "#43342a",
    textoSuave: "#8a7560",
    linha: "#e8d6c6",
    suave: "#fbf3ee",
    capa: "linear-gradient(160deg, #f6e7da, #fffaf6)",
  },
  fontes: {
    corpo: '"Cormorant Garamond", Georgia, serif',
    destaque: '"Cormorant Garamond", Georgia, serif',
  },
  estiloNome: "grande",
  ornamento: "filete",
});

export default cremeSereno;

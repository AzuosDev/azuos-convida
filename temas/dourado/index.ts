import { criarTema } from "../base/criarTema";

export const dourado = criarTema({
  slug: "dourado",
  nome: "Dourado clássico",
  descricao: "Monograma serifado, caligrafia e dourado sobre papel creme.",
  tiposIndicados: ["casamento", "cha-de-panela"],
  paleta: {
    primaria: "#bb8b2a",
    primariaEscura: "#95691a",
    sobrePrimaria: "#fffaf0",
    fundo: "#fdf2e3",
    fundoPagina: "#e9d3b9",
    cena: "linear-gradient(165deg, #f3dfc5, #d9bb9b)",
    texto: "#473620",
    textoSuave: "#8d7549",
    linha: "#e6c88c",
    suave: "#fbefda",
    capa: "linear-gradient(160deg, #f4e1be, #fdf2e3)",
  },
  fontes: {
    corpo: '"Cormorant Garamond", Georgia, serif',
    destaque: '"Dancing Script", cursive',
    monograma: '"Playfair Display", Georgia, serif',
    pesoDestaque: 600,
  },
  estiloNome: "manuscrita",
  // A caligrafia é mais larga que a dos outros temas: sem reduzir, um nome
  // comprido quebra em três linhas.
  escalaNome: 0.62,
  ornamento: "folha",
  monograma: "ornamentado",
  // Capa em faixa larga, não no retrato 4/5 dos demais temas.
  proporcaoFoto: "8 / 5",
});

export default dourado;

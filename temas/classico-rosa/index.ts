import { criarTema } from "../base/criarTema";

export const classicoRosa = criarTema({
  slug: "classico-rosa",
  nome: "Clássico rosa",
  descricao: "Caligrafia e rosé sobre papel branco. O convite de casamento de sempre.",
  tiposIndicados: ["casamento", "cha-de-panela"],
  paleta: {
    primaria: "#eeb4ba",
    primariaEscura: "#d98e97",
    sobrePrimaria: "#ffffff",
    fundo: "#ffffff",
    fundoPagina: "#f6f1f1",
    cena: "linear-gradient(165deg, #fbeff2, #f3dde3)",
    texto: "#1d1d1d",
    textoSuave: "#8a7d7d",
    linha: "#f0cdd1",
    suave: "#fbf6f6",
    capa: "linear-gradient(160deg, #f7e4e6, #fbf6f6)",
  },
  fontes: {
    corpo: '"Cormorant Garamond", Georgia, serif',
    destaque: '"Great Vibes", cursive',
  },
  estiloNome: "manuscrita",
  ornamento: "losango",
});

export default classicoRosa;

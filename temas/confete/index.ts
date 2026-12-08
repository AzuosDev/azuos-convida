import { criarTema } from "../base/criarTema";

export const confete = criarTema({
  slug: "confete",
  nome: "Confete",
  descricao: "Cores vivas e tipografia redonda. A cara de aniversário.",
  tiposIndicados: ["aniversario", "festa"],
  paleta: {
    primaria: "#7a4fd0",
    primariaEscura: "#5b3fa8",
    sobrePrimaria: "#ffffff",
    fundo: "#fdfbff",
    fundoPagina: "#ded0ff",
    cena: "linear-gradient(165deg, #eee6ff, #ded0ff)",
    texto: "#2f2440",
    textoSuave: "#6d6382",
    linha: "#e2d8f7",
    suave: "#f4eeff",
    capa: "linear-gradient(160deg, #e8dcff, #fdfbff)",
  },
  fontes: {
    corpo: '"Outfit", system-ui, sans-serif',
    destaque: '"Outfit", system-ui, sans-serif',
  },
  estiloNome: "grande",
  ornamento: "ponto",
});

export default confete;

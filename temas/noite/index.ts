import { criarTema } from "../base/criarTema";

export const noite = criarTema({
  slug: "noite",
  nome: "Noite",
  descricao: "Papel escuro com dourado discreto. Para festa à noite e formatura.",
  tiposIndicados: ["formatura", "festa"],
  paleta: {
    primaria: "#e4cfa3",
    primariaEscura: "#c9ad79",
    sobrePrimaria: "#1d1826",
    fundo: "#1d1826",
    fundoPagina: "#15121c",
    cena: "linear-gradient(165deg, #241f2e, #15121c)",
    texto: "#efe9f5",
    textoSuave: "#a99fb4",
    linha: "#3a3248",
    suave: "#241f2e",
    capa: "linear-gradient(160deg, #2b2338, #1d1826)",
  },
  fontes: {
    corpo: '"Outfit", system-ui, sans-serif',
    destaque: '"Outfit", system-ui, sans-serif',
  },
  estiloNome: "caixa",
  ornamento: "ponto",
  escuro: true,
});

export default noite;

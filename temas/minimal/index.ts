import { criarTema } from "../base/criarTema";

export const minimal = criarTema({
  slug: "minimal",
  nome: "Minimalista",
  descricao: "Preto no branco, só tipografia. Serve para qualquer festa.",
  tiposIndicados: ["festa", "formatura", "aniversario"],
  paleta: {
    primaria: "#1f1f24",
    primariaEscura: "#000000",
    sobrePrimaria: "#ffffff",
    fundo: "#ffffff",
    fundoPagina: "#e3e3e5",
    cena: "linear-gradient(165deg, #f2f2f3, #e3e3e5)",
    texto: "#16161a",
    textoSuave: "#6b6b73",
    linha: "#e2e2e5",
    suave: "#f7f7f8",
    capa: "linear-gradient(160deg, #f0f0f1, #ffffff)",
  },
  fontes: {
    corpo: '"Outfit", system-ui, sans-serif',
    destaque: '"Outfit", system-ui, sans-serif',
  },
  estiloNome: "caixa",
  ornamento: "filete",
});

export default minimal;

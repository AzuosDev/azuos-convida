// Traduz a definição do tema nas variáveis --t-* que o CSS da base consome.
// É o único lugar onde cor de tema vira CSS: nenhum componente escreve cor.
import type { CSSProperties } from "react";
import type { DefinicaoTema } from "../tipos";

export function variaveisDoTema(tema: DefinicaoTema): CSSProperties {
  const { paleta, fontes, escuro } = tema;
  return {
    "--t-primaria": paleta.primaria,
    "--t-primaria-escura": paleta.primariaEscura,
    "--t-sobre-primaria": paleta.sobrePrimaria,
    "--t-fundo": paleta.fundo,
    "--t-texto": paleta.texto,
    "--t-texto-suave": paleta.textoSuave,
    "--t-linha": paleta.linha,
    "--t-suave": paleta.suave,
    "--t-capa": paleta.capa,
    "--t-fonte": fontes.corpo,
    "--t-fonte-destaque": fontes.destaque,
    "--t-fonte-monograma": fontes.monograma ?? fontes.destaque,
    "--t-peso-destaque": fontes.pesoDestaque ?? 400,
    "--t-escala-nome": tema.escalaNome ?? 1,
    "--t-proporcao-foto": tema.proporcaoFoto ?? "4 / 5",
    "--t-erro": escuro ? "#f08a84" : "#c0392b",
    // A folha sobre a mesa, no desktop: num papel escuro a sombra some, então
    // o relevo vem de um fio de luz na borda.
    "--t-sombra-folha": escuro
      ? `0 30px 70px -40px #000, inset 0 0 0 1px ${paleta.linha}`
      : "0 30px 70px -40px rgb(0 0 0 / 0.45)",
  } as CSSProperties;
}

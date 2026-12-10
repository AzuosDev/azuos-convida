// Registro de temas do Azuos Convida.
// A ordem importa: o plano grátis libera os primeiros da lista
// (ver `temasPermitidos` em lib/planos.ts).
//
// Para acrescentar um tema: criar `temas/<slug>/index.ts` chamando `criarTema`
// com paleta, fontes, estilo do nome e ornamento, e registrar aqui. A estrutura
// das páginas vem de `temas/base/` — nenhum tema reescreve layout.
import { classicoRosa } from "./classico-rosa";
import { confete } from "./confete";
import { cremeSereno } from "./creme-sereno";
import { dourado } from "./dourado";
import { minimal } from "./minimal";
import { noite } from "./noite";
import { salvia } from "./salvia";
import type { Tema } from "./tipos";
import type { TipoEvento } from "@/lib/tiposEvento";

export const TEMA_PADRAO = "classico-rosa";

const REGISTRADOS = [classicoRosa, dourado, cremeSereno, salvia, confete, noite, minimal];

export const temas: Record<string, Tema> = Object.fromEntries(
  REGISTRADOS.map((tema) => [tema.slug, tema]),
);

export const listaDeTemas = REGISTRADOS;

/** Devolve o tema pedido ou o tema padrão quando o slug não existir. */
export function obterTema(slug?: string | null): Tema {
  return (slug && temas[slug]) || temas[TEMA_PADRAO];
}

/** Primeiro tema indicado para o tipo de festa; o padrão quando não houver. */
export function temaDoTipo(tipo: TipoEvento): string {
  return (REGISTRADOS.find((tema) => tema.tiposIndicados.includes(tipo)) ?? classicoRosa).slug;
}

/** Resumo de cada tema para as telas do painel (sem componentes). */
export function resumoDosTemas() {
  return REGISTRADOS.map(({ slug, nome, descricao, tiposIndicados, estiloNome }) => ({
    slug,
    nome,
    descricao,
    tiposIndicados,
    script: estiloNome === "manuscrita",
  }));
}

export type { Tema } from "./tipos";

// Registro de temas do Azuos Convida.
// Para adicionar um tema: criar a pasta em `temas/<slug>/` seguindo o contrato
// de `temas/tipos.ts` e registrar aqui.
import { classicoRosa } from "./classico-rosa";
import type { Tema } from "./tipos";

export const TEMA_PADRAO = "classico-rosa";

export const temas: Record<string, Tema> = {
  [classicoRosa.slug]: classicoRosa,
};

export const listaDeTemas = Object.values(temas);

/** Devolve o tema pedido ou o tema padrão quando o slug não existir. */
export function obterTema(slug?: string | null): Tema {
  return (slug && temas[slug]) || temas[TEMA_PADRAO];
}

export type { Tema } from "./tipos";

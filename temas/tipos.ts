// Contrato que todo tema do Azuos Convida precisa cumprir.
import type { ComponentType } from "react";
import type { EventoView, PresenteView } from "@/lib/tipos";

export type Paleta = {
  primaria: string;
  primariaEscura: string;
  fundo: string;
  fundoPagina: string;
  texto: string;
};

export type PropsConvite = { evento: EventoView };
export type PropsListaPresentes = { evento: EventoView; presentes: PresenteView[] };
export type PropsObrigado = { evento: EventoView; status?: string };

export type Tema = {
  slug: string;
  nome: string;
  descricao: string;
  paleta: Paleta;
  Convite: ComponentType<PropsConvite>;
  ListaPresentes: ComponentType<PropsListaPresentes>;
  Obrigado: ComponentType<PropsObrigado>;
};

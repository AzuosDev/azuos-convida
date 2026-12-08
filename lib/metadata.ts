import type { Metadata } from "next";
import type { EventoView } from "./tipos";
import { urlDoSite } from "./site";

/** Metadata/OpenGraph do evento — é o que aparece ao compartilhar o link no WhatsApp. */
export function metadataDoEvento(evento: EventoView | null, sufixo?: string): Metadata {
  if (!evento) return { title: "Convite não encontrado — Azuos Convida" };

  const titulo = sufixo ? `${sufixo} — ${evento.titulo}` : evento.titulo;
  const descricao = [
    `${evento.nomesAnfitrioes} ${evento.chamada.toLowerCase()}`,
    evento.data?.curta,
    evento.localPrincipal?.nome,
  ]
    .filter(Boolean)
    .join(" · ");

  const foto = evento.fotos.topo || evento.fotos.meio || evento.fotos.final;
  const url = `${urlDoSite()}/${evento.slug}`;

  return {
    title: titulo,
    description: descricao,
    alternates: { canonical: sufixo ? undefined : url },
    openGraph: {
      type: "website",
      locale: "pt_BR",
      url,
      siteName: "Azuos Convida",
      title: titulo,
      description: descricao,
      images: foto ? [foto] : [],
    },
    twitter: {
      card: foto ? "summary_large_image" : "summary",
      title: titulo,
      description: descricao,
      images: foto ? [foto] : [],
    },
  };
}

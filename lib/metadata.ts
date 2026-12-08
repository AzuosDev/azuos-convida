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

  // Convite sem foto nenhuma não vai sem imagem para o WhatsApp: cai na OG
  // padrão da plataforma (public/og-plataforma.png).
  const foto = evento.fotos.topo || evento.fotos.meio || evento.fotos.final;
  const imagens = [foto || "/og-plataforma.png"];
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
      images: imagens,
    },
    twitter: {
      card: "summary_large_image",
      title: titulo,
      description: descricao,
      images: imagens,
    },
  };
}

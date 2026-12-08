import type { Metadata } from "next";
import { urlDoSite } from "@/lib/site";

/** OpenGraph das telas da PLATAFORMA (landing, entrar, cadastrar, painel).
 *  Os convites não passam por aqui: cada evento monta a própria OG com as
 *  fotos do convite, em lib/metadata.ts. */
export function metadataPlataforma(titulo: string, descricao: string): Metadata {
  const site = urlDoSite();
  const imagem = {
    url: "/og-plataforma.png",
    width: 1200,
    height: 630,
    alt: "Azuos Convida — convite digital com lista de presentes",
  };

  return {
    title: titulo,
    description: descricao,
    openGraph: {
      type: "website",
      locale: "pt_BR",
      url: site,
      siteName: "Azuos Convida",
      title: titulo,
      description: descricao,
      images: [imagem],
    },
    twitter: { card: "summary_large_image", title: titulo, description: descricao, images: [imagem] },
  };
}

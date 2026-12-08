import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { buscarEventoPublicado, situacaoDoConvite } from "@/lib/evento";
import { metadataDoEvento } from "@/lib/metadata";
import { obterTema } from "@/temas";
import ConviteIndisponivel from "../ConviteIndisponivel";

type Props = { params: { slug: string } };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const evento = await buscarEventoPublicado(params.slug);
  if (evento) return metadataDoEvento(evento);
  // Convite fora do ar não vira prévia no WhatsApp nem entra em busca.
  return { title: "Convite ainda não publicado — Azuos Convida", robots: { index: false } };
}

export default async function PaginaConvite({ params }: Props) {
  const evento = await buscarEventoPublicado(params.slug);

  if (!evento) {
    const situacao = await situacaoDoConvite(params.slug);
    if (situacao === "inexistente") notFound();
    return <ConviteIndisponivel expirado={situacao === "expirado"} />;
  }

  const { Convite } = obterTema(evento.tema);
  return <Convite evento={evento} />;
}

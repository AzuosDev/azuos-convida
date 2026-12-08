import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { buscarEventoPublicado } from "@/lib/evento";
import { metadataDoEvento } from "@/lib/metadata";
import { obterTema } from "@/temas";

type Props = { params: { slug: string } };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return metadataDoEvento(await buscarEventoPublicado(params.slug));
}

export default async function PaginaConvite({ params }: Props) {
  const evento = await buscarEventoPublicado(params.slug);
  if (!evento) notFound();

  const { Convite } = obterTema(evento.tema);
  return <Convite evento={evento} />;
}

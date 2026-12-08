import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { buscarEventoPublicado, buscarPresentes } from "@/lib/evento";
import { metadataDoEvento } from "@/lib/metadata";
import { obterTema } from "@/temas";

type Props = { params: { slug: string } };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return metadataDoEvento(await buscarEventoPublicado(params.slug), "Lista de presentes");
}

export default async function PaginaPresentes({ params }: Props) {
  const evento = await buscarEventoPublicado(params.slug);
  if (!evento) notFound();

  const presentes = await buscarPresentes(evento.id, evento.acrescimoPercentual);
  const { ListaPresentes } = obterTema(evento.tema);
  return <ListaPresentes evento={evento} presentes={presentes} />;
}

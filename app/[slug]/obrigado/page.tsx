import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { buscarEventoPublicado } from "@/lib/evento";
import { metadataDoEvento } from "@/lib/metadata";
import { obterTema } from "@/temas";

type Props = { params: { slug: string }; searchParams: { status?: string } };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const metadata = metadataDoEvento(await buscarEventoPublicado(params.slug), "Obrigado");
  return { ...metadata, robots: { index: false } };
}

export default async function PaginaObrigado({ params, searchParams }: Props) {
  const evento = await buscarEventoPublicado(params.slug);
  if (!evento) notFound();

  const { Obrigado } = obterTema(evento.tema);
  return <Obrigado evento={evento} status={searchParams.status} />;
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { buscarEventoPublicado, buscarPresentes, situacaoDoConvite } from "@/lib/evento";
import { metadataDoEvento } from "@/lib/metadata";
import { obterTema } from "@/temas";
import ConviteIndisponivel from "../../ConviteIndisponivel";

type Props = { params: { slug: string } };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const evento = await buscarEventoPublicado(params.slug);
  if (evento) return metadataDoEvento(evento, "Lista de presentes");
  return { title: "Convite ainda não publicado — Azuos Convida", robots: { index: false } };
}

export default async function PaginaPresentes({ params }: Props) {
  const evento = await buscarEventoPublicado(params.slug);

  if (!evento) {
    const situacao = await situacaoDoConvite(params.slug);
    if (situacao === "inexistente") notFound();
    return <ConviteIndisponivel expirado={situacao === "expirado"} />;
  }

  const presentes = await buscarPresentes(evento.id, evento.acrescimoPercentual);
  const { ListaPresentes } = obterTema(evento.tema);
  return <ListaPresentes evento={evento} presentes={presentes} />;
}

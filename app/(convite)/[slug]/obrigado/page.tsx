import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { buscarEventoPublicado, buscarPagamentoDoConvidado, situacaoDoConvite } from "@/lib/evento";
import { metadataDoEvento } from "@/lib/metadata";
import { obterTema } from "@/temas";
import ConviteIndisponivel from "../../ConviteIndisponivel";

type Props = { params: { slug: string }; searchParams: { status?: string; p?: string } };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const metadata = metadataDoEvento(await buscarEventoPublicado(params.slug), "Obrigado");
  return { ...metadata, robots: { index: false } };
}

export default async function PaginaObrigado({ params, searchParams }: Props) {
  const evento = await buscarEventoPublicado(params.slug);

  if (!evento) {
    const situacao = await situacaoDoConvite(params.slug);
    if (situacao === "inexistente") notFound();
    return <ConviteIndisponivel expirado={situacao === "expirado"} />;
  }

  // `p` é o id do registro criado em /api/presentear — serve para mostrar o
  // presente certo e o código que o anfitrião vai procurar no extrato.
  const pagamento = await buscarPagamentoDoConvidado(evento.id, searchParams.p);

  const { Obrigado } = obterTema(evento.tema);
  return <Obrigado evento={evento} status={searchParams.status} pagamento={pagamento} />;
}

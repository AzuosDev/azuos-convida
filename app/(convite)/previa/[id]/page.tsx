// Pré-visualização do convite para o anfitrião, dentro do grupo (convite).
// Fica aqui de propósito: assim a prévia carrega SÓ o CSS do tema do evento,
// e o painel a mostra num iframe — nada da plataforma vaza para o tema.
// Mostra também rascunhos, mas apenas para o dono do evento.
import { isValidObjectId } from "mongoose";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { conectar } from "@/lib/db";
import { montarEventoView } from "@/lib/evento";
import { usuarioDaSessao } from "@/lib/painel";
import Evento from "@/models/Evento";
import { obterTema } from "@/temas";
import MolduraConvite from "../../MolduraConvite";

export const metadata: Metadata = { title: "Prévia do convite", robots: { index: false } };

type Props = { params: { id: string } };

export default async function PaginaPrevia({ params }: Props) {
  const usuario = await usuarioDaSessao();
  if (!usuario) redirect("/entrar");
  if (!isValidObjectId(params.id)) notFound();

  await conectar();
  // O anfitriaoId entra na consulta: ninguém pré-visualiza o evento de outra pessoa.
  const doc = await Evento.findOne({ _id: params.id, anfitriaoId: usuario.id }).lean();
  if (!doc) notFound();

  const evento = montarEventoView(doc as Record<string, any>);
  const { Convite, paleta } = obterTema(evento.tema);

  return (
    <MolduraConvite paleta={paleta}>
      <Convite evento={evento} />
    </MolduraConvite>
  );
}

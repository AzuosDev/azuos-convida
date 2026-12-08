// Pré-visualização do convite para o anfitrião, dentro do grupo (convite).
// Fica aqui de propósito: assim a prévia carrega SÓ o CSS do tema do evento,
// e o painel a mostra num iframe — nada da plataforma vaza para o tema.
// Mostra também rascunhos, mas apenas para o dono do evento — e para o admin
// da Azuos, que usa esta tela como "ver como anfitrião" (somente leitura).
import { isValidObjectId } from "mongoose";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { adminDaSessao } from "@/lib/admin";
import { conectar } from "@/lib/db";
import { contaMpDoEvento, montarEventoView } from "@/lib/evento";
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
  // A exceção é o admin, que precisa ver o convite para dar suporte (o acesso
  // fica registrado no LogAdmin pela rota /api/admin/ver-como).
  const ehAdmin = usuario.papel === "admin" && Boolean(await adminDaSessao());
  const filtro = ehAdmin ? { _id: params.id } : { _id: params.id, anfitriaoId: usuario.id };
  const doc = await Evento.findOne(filtro).lean();
  if (!doc) notFound();

  const registro = doc as Record<string, any>;
  const evento = montarEventoView(registro, await contaMpDoEvento(registro));
  const { Convite, paleta, escuro } = obterTema(evento.tema);

  return (
    <MolduraConvite paleta={paleta} escuro={escuro}>
      <Convite evento={evento} previa />
    </MolduraConvite>
  );
}

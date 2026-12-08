// Layout das páginas do convidado: convite, lista de presentes e obrigado.
// Carrega SÓ o tema do evento — nada de styles/plataforma.css.
import { buscarEventoPublicado } from "@/lib/evento";
import { obterTema } from "@/temas";
import MolduraConvite from "../MolduraConvite";

export default async function LayoutConvite({
  children,
  params,
}: {
  children: React.ReactNode;
  params: { slug: string };
}) {
  // Consulta em cache por requisição: a página filha reaproveita a mesma leitura.
  const evento = await buscarEventoPublicado(params.slug);
  const { paleta, escuro } = obterTema(evento?.tema);
  return (
    <MolduraConvite paleta={paleta} escuro={escuro}>
      {children}
    </MolduraConvite>
  );
}

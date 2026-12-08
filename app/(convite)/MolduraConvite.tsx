// Moldura das páginas do convidado. Recebe a paleta do tema do evento e pinta
// o fundo da página com ela — nenhuma cor da plataforma entra aqui.
import type { Paleta } from "@/temas/tipos";
import s from "./convite.module.css";

export default function MolduraConvite({
  paleta,
  children,
}: {
  paleta: Paleta;
  children: React.ReactNode;
}) {
  return (
    <div
      className={s.moldura}
      style={
        {
          "--convite-fundo-pagina": paleta.fundoPagina,
          "--convite-texto": paleta.texto,
        } as React.CSSProperties
      }
    >
      {children}
    </div>
  );
}

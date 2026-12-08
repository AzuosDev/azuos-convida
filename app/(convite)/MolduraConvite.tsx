// Moldura das páginas do convidado. Recebe a paleta do tema do evento e pinta
// a página com ela — nenhuma cor da plataforma entra aqui.
//
// No celular a moldura é só o fundo atrás do papel. No desktop ela é a mesa:
// o convite tem 480px por decisão de produto, e sem isso sobrariam duas faixas
// cinzas dos lados.
import type { Paleta } from "@/temas/tipos";
import s from "./convite.module.css";

export default function MolduraConvite({
  paleta,
  escuro,
  children,
}: {
  paleta: Paleta;
  escuro?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={s.moldura}
      style={
        {
          "--convite-fundo-pagina": paleta.fundoPagina,
          "--convite-cena": paleta.cena,
          "--convite-texto": paleta.texto,
          colorScheme: escuro ? "dark" : "light",
        } as React.CSSProperties
      }
    >
      {children}
    </div>
  );
}

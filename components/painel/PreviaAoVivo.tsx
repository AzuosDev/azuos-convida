"use client";
// Prévia do convite dentro da moldura de celular, no editor.
//
// Fica num componente de cliente só por um motivo: quando o anfitrião salva
// algo (tema, dados, fotos), o iframe precisa recarregar sozinho. Quem salvou
// chama `avisarPrevia()`; a página inteira não recarrega.
import { useEffect, useState } from "react";
import s from "./painel.module.css";

const EVENTO = "azuos:previa";

/** Avisa a prévia de que o convite mudou. */
export function avisarPrevia() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(EVENTO));
}

export default function PreviaAoVivo({ eventoId }: { eventoId: string }) {
  const [versao, setVersao] = useState(0);

  useEffect(() => {
    const aoMudar = () => setVersao((v) => v + 1);
    window.addEventListener(EVENTO, aoMudar);
    return () => window.removeEventListener(EVENTO, aoMudar);
  }, []);

  return (
    <div className={s.molduraTela}>
      <iframe
        key={versao}
        className={s.molduraQuadro}
        src={`/previa/${eventoId}${versao ? `?v=${versao}` : ""}`}
        title="Prévia do convite"
        loading="lazy"
      />
    </div>
  );
}

// Monograma ornamentado: as iniciais com "&" no meio, uma voluta de cada lado
// e um coração embaixo — o arranjo de um convite impresso. Desenhado em SVG
// com a cor do tema (`currentColor`); nenhuma imagem para carregar.
//
// Só os temas com `monograma: "ornamentado"` usam este bloco; nos demais as
// iniciais continuam sobre a foto de capa, como sempre.
import s from "./tema.module.css";

/** Voluta da direita; a da esquerda é a mesma, espelhada no CSS. */
function Voluta({ classe }: { classe: string }) {
  return (
    <svg className={`${s.monogramaVoluta} ${classe}`} viewBox="0 0 72 34" aria-hidden="true">
      <path
        d="M0 17c13 0 19-13 33-13 12 0 22 6 22 14 0 6-5 11-11 11-5 0-9-4-9-8 0-4 3-7 7-7 3 0 5 2 5 4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function Monograma({ iniciais }: { iniciais: string }) {
  const [primeira, ...resto] = [...iniciais];
  const segunda = resto.join("");

  return (
    <div className={s.monogramaBloco} aria-label={iniciais}>
      <div className={s.monogramaLinha} aria-hidden="true">
        <Voluta classe={s.volutaEsquerda} />
        <span className={s.monogramaInicial}>{primeira}</span>
        {segunda && (
          <>
            <span className={s.monogramaE}>&amp;</span>
            <span className={s.monogramaInicial}>{segunda}</span>
          </>
        )}
        <Voluta classe={s.volutaDireita} />
      </div>
      <svg className={s.monogramaCoracao} viewBox="0 0 24 21" aria-hidden="true">
        <path
          d="M12 19.5S1.5 13 1.5 6.8A5.3 5.3 0 0 1 12 4.9 5.3 5.3 0 0 1 22.5 6.8C22.5 13 12 19.5 12 19.5Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

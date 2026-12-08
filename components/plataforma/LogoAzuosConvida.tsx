// Marca do Azuos Convida: um envelope de convite com um coração saindo dele e
// um confete solto em volta. Sem "</>" e sem nada que lembre tecnologia.
// As cores saem das variáveis --az-* , então a logo acompanha o modo claro/escuro.
import s from "./logo.module.css";

type Props = {
  /** "completa" = selo + nome; "selo" = só o envelope. */
  variante?: "completa" | "selo";
  /** Altura do selo em px. O nome acompanha. */
  tamanho?: number;
  className?: string;
};

function Selo({ tamanho }: { tamanho: number }) {
  return (
    <svg
      className={s.selo}
      viewBox="0 0 44 40"
      width={(tamanho * 44) / 40}
      height={tamanho}
      role="presentation"
      aria-hidden="true"
    >
      {/* confete */}
      <circle cx="6.5" cy="6" r="1.8" className={s.confete} />
      <circle cx="38" cy="8.5" r="1.3" className={s.confete} />
      <path d="M34.5 2.2 36.3 4" className={s.risco} />

      {/* corpo do envelope */}
      <rect x="3" y="10" width="38" height="27" rx="7.5" className={s.papel} />

      {/* aba fechada */}
      <path d="M4.4 12.1 22 24.2 39.6 12.1" className={s.aba} />

      {/* coração: contorno no tom do papel para destacar sobre a aba */}
      <g transform="translate(15 0) scale(0.65)">
        <path
          d="M12 21s-6.7-4.3-9-8.2C.6 8.9 3.2 5 6.8 5 9 5 10.8 6.2 12 8c1.2-1.8 3-3 5.2-3 3.6 0 6.2 3.9 3.8 7.8C18.7 16.7 12 21 12 21Z"
          className={s.coracaoHalo}
        />
        <path
          d="M12 21s-6.7-4.3-9-8.2C.6 8.9 3.2 5 6.8 5 9 5 10.8 6.2 12 8c1.2-1.8 3-3 5.2-3 3.6 0 6.2 3.9 3.8 7.8C18.7 16.7 12 21 12 21Z"
          className={s.coracao}
        />
      </g>
    </svg>
  );
}

export default function LogoAzuosConvida({
  variante = "completa",
  tamanho = 32,
  className = "",
}: Props) {
  if (variante === "selo") {
    return (
      <span className={`${s.marca} ${className}`} aria-label="Azuos Convida">
        <Selo tamanho={tamanho} />
      </span>
    );
  }

  return (
    <span className={`${s.marca} ${className}`}>
      <Selo tamanho={tamanho} />
      <span className={s.nome} style={{ fontSize: tamanho * 0.62 }}>
        Azuos <span className={s.nomeForte}>Convida</span>
      </span>
    </span>
  );
}

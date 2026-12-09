// Ícones de linha da PLATAFORMA (painel, landing, assistente).
// Desenhados aqui, em SVG: nada de emoji e nada de biblioteca de ícones.
// O traço é o mesmo em todos (1.6, pontas redondas), para o conjunto parecer
// uma família só. A cor vem do currentColor de quem usa.
import type { ReactNode } from "react";

export type NomeIcone =
  | "festa"
  | "coracao"
  | "cartao"
  | "presente"
  | "envelope"
  | "link"
  | "check"
  | "calendario"
  | "relogio"
  | "pin"
  | "foto"
  | "paleta"
  | "pessoas"
  | "grafico"
  | "compartilhar"
  | "direita"
  | "esquerda"
  | "mais"
  | "celular"
  | "monitor"
  | "olho"
  | "lua"
  | "sol"
  | "zap"
  | "escudo"
  | "raio"
  | "lapis"
  | "lixo"
  | "copiar"
  | "baixar"
  | "casa"
  | "taca"
  | "pix";

const DESENHOS: Record<NomeIcone, ReactNode> = {
  festa: (
    <>
      <path d="M4.5 20.5 9 9l6 6-11.5 4.5a.7.7 0 0 1-.9-.9z" />
      <path d="m14.5 8.5 1-1M17 12h1.5M12 5.5V4M19 16l1 1M18.5 6.5 20 5" />
      <circle cx="12" cy="12" r=".6" fill="currentColor" />
    </>
  ),
  coracao: <path d="M12 20s-7.5-4.6-7.5-9.4A4.1 4.1 0 0 1 12 8a4.1 4.1 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z" />,
  cartao: (
    <>
      <rect x="3.5" y="5" width="17" height="14" rx="2.4" />
      <path d="M3.5 9.5h17M7 14.5h3" />
    </>
  ),
  presente: (
    <>
      <rect x="3.5" y="9" width="17" height="11" rx="2" />
      <path d="M3.5 13h17M12 9v11" />
      <path d="M12 9S10.8 5 8.8 5a2 2 0 0 0 0 4zM12 9s1.2-4 3.2-4a2 2 0 0 1 0 4z" />
    </>
  ),
  envelope: (
    <>
      <rect x="3" y="5.5" width="18" height="13" rx="2.2" />
      <path d="m3.6 7 7.3 5.3a2 2 0 0 0 2.2 0L20.4 7" />
    </>
  ),
  link: (
    <>
      <path d="M10 13.5a3.6 3.6 0 0 0 5.2.3l2.6-2.6a3.6 3.6 0 0 0-5.1-5.1l-1.3 1.3" />
      <path d="M14 10.5a3.6 3.6 0 0 0-5.2-.3l-2.6 2.6a3.6 3.6 0 0 0 5.1 5.1l1.3-1.3" />
    </>
  ),
  check: <path d="m5 12.5 4.4 4.4L19 7.5" strokeWidth={2.1} />,
  calendario: (
    <>
      <rect x="3.5" y="5.5" width="17" height="15" rx="2.4" />
      <path d="M3.5 10h17M8 3.5v4M16 3.5v4" />
    </>
  ),
  relogio: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 1.8" />
    </>
  ),
  pin: (
    <>
      <path d="M19 10.5c0 5-7 10-7 10s-7-5-7-10a7 7 0 1 1 14 0z" />
      <circle cx="12" cy="10.3" r="2.5" />
    </>
  ),
  foto: (
    <>
      <rect x="3.5" y="5" width="17" height="14" rx="2.4" />
      <circle cx="8.8" cy="10" r="1.5" />
      <path d="m4.5 17 4.6-4.2a1.8 1.8 0 0 1 2.4 0L17 18" />
    </>
  ),
  paleta: (
    <>
      <path d="M12 3.5a8.5 8.5 0 0 0 0 17c1.3 0 2-.9 2-1.9 0-1.4-1.3-1.8-1.3-3 0-.8.7-1.4 1.6-1.4h1.6a4.6 4.6 0 0 0 4.6-4.6C20.5 6.3 16.6 3.5 12 3.5z" />
      <circle cx="8.2" cy="9.4" r="1" />
      <circle cx="12" cy="7.4" r="1" />
      <circle cx="15.6" cy="9.6" r="1" />
    </>
  ),
  pessoas: (
    <>
      <circle cx="9.3" cy="8.6" r="3.1" />
      <path d="M3.8 19.2a5.6 5.6 0 0 1 11 0" />
      <path d="M16.2 6.2a3.1 3.1 0 0 1 0 5.6M17.6 14.4a5.6 5.6 0 0 1 2.6 4.8" />
    </>
  ),
  grafico: (
    <>
      <path d="M4 19.5h16" />
      <path d="M7 16.5v-4M12 16.5v-8M17 16.5v-6" />
    </>
  ),
  compartilhar: (
    <>
      <circle cx="17.5" cy="6" r="2.6" />
      <circle cx="6.5" cy="12" r="2.6" />
      <circle cx="17.5" cy="18" r="2.6" />
      <path d="m8.8 10.8 6.4-3.5M8.8 13.2l6.4 3.5" />
    </>
  ),
  direita: <path d="M5 12h13M13 6.5l5.5 5.5L13 17.5" strokeWidth={1.8} />,
  esquerda: <path d="M19 12H6M11 6.5 5.5 12 11 17.5" strokeWidth={1.8} />,
  mais: <path d="M12 5.5v13M5.5 12h13" strokeWidth={1.9} />,
  celular: (
    <>
      <rect x="7" y="3" width="10" height="18" rx="2.6" />
      <path d="M10.8 17.8h2.4" />
    </>
  ),
  monitor: (
    <>
      <rect x="3" y="4.5" width="18" height="12" rx="2.2" />
      <path d="M9 20h6M12 16.5V20" />
    </>
  ),
  olho: (
    <>
      <path d="M2.8 12s3.5-6 9.2-6 9.2 6 9.2 6-3.5 6-9.2 6-9.2-6-9.2-6z" />
      <circle cx="12" cy="12" r="2.6" />
    </>
  ),
  lua: <path d="M20 14.2A8.4 8.4 0 0 1 9.8 4 8.5 8.5 0 1 0 20 14.2z" />,
  sol: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.8v2M12 19.2v2M4.3 4.3l1.4 1.4M18.3 18.3l1.4 1.4M2.8 12h2M19.2 12h2M4.3 19.7l1.4-1.4M18.3 5.7l1.4-1.4" />
    </>
  ),
  zap: (
    <>
      <path d="M20.2 11.6a8.2 8.2 0 0 1-12.3 7.1L3.8 20l1.3-4a8.2 8.2 0 1 1 15.1-4.4z" />
      <path
        d="M9 9.6c0 3 2.4 5.4 5.4 5.4.6 0 1-.5 1-1.1v-.8l-1.8-.8-.9 1a6 6 0 0 1-2.1-2.1l1-.9-.8-1.8h-.8c-.6 0-1 .5-1 1.1z"
        fill="currentColor"
        stroke="none"
      />
    </>
  ),
  escudo: (
    <>
      <path d="M12 3.2 5 6v5.5c0 4.3 2.9 7.5 7 9.3 4.1-1.8 7-5 7-9.3V6z" />
      <path d="m9.2 12 2 2 3.6-3.8" />
    </>
  ),
  raio: <path d="M13.2 3 5.8 13.2h5.2L10.2 21l7.6-10.4h-5.2z" />,
  lapis: (
    <>
      <path d="M4.5 19.5h4L19 9a2.5 2.5 0 0 0-3.5-3.5L5 16z" />
      <path d="m14.5 6.8 2.7 2.7" />
    </>
  ),
  lixo: (
    <>
      <path d="M4.8 6.8h14.4M9.5 6.8V5.2c0-.7.6-1.2 1.2-1.2h2.6c.7 0 1.2.5 1.2 1.2v1.6" />
      <path d="M6.6 6.8 7.4 19c0 .8.7 1.4 1.5 1.4h6.2c.8 0 1.5-.6 1.5-1.4l.8-12.2" />
    </>
  ),
  baixar: (
    <>
      <path d="M12 4v10.5" />
      <path d="m7.8 10.6 4.2 4.2 4.2-4.2" />
      <path d="M5 19h14" />
    </>
  ),
  copiar: (
    <>
      <rect x="9" y="9" width="11" height="11" rx="2.2" />
      <path d="M5.5 15H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v.5" />
    </>
  ),
  casa: (
    <>
      <path d="m4 10.3 8-6.3 8 6.3V19a1.4 1.4 0 0 1-1.4 1.4H5.4A1.4 1.4 0 0 1 4 19z" />
      <path d="M9.6 20.4v-6h4.8v6" />
    </>
  ),
  taca: (
    <>
      <path d="M7 4h10l-.8 5.2a4.3 4.3 0 0 1-8.4 0z" />
      <path d="M12 13.5V20M8.5 20h7" />
    </>
  ),
  pix: (
    <>
      <path d="M12 3.6 20.4 12 12 20.4 3.6 12z" />
      <path d="M8.2 8.2 12 12l3.8-3.8M8.2 15.8 12 12l3.8 3.8" />
    </>
  ),
};

// Tamanho padrão em `em`: o ícone acompanha a letra de quem o usa. Sem isso,
// um <Icone> sem classe de tamanho vira um desenho gigante — o globals.css dá
// `display: block; max-width: 100%` a todo svg, e ele estica até a largura do
// bloco. As regras `.classe svg { width; height }` do CSS Module continuam
// mandando, porque CSS ganha de atributo.
export default function Icone({ nome, className }: { nome: NomeIcone; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {DESENHOS[nome]}
    </svg>
  );
}

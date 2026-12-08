/* eslint-disable @next/next/no-img-element */
import fs from "fs";
import path from "path";
import s from "./tema.module.css";

const fades = { baixo: s.fadeBaixo, ambos: s.fadeAmbos, cima: s.fadeCima };

/** Mostra a foto; se o arquivo local não existir, cai num placeholder rosa. */
export default function Foto({
  src,
  fade,
  children,
}: {
  src: string;
  fade: keyof typeof fades;
  children?: React.ReactNode;
}) {
  if (!src) return null;
  const externa = /^https?:\/\//.test(src);
  const existe = externa || fs.existsSync(path.join(process.cwd(), "public", src));
  return (
    <div className={`${s.foto} ${fades[fade]}`}>
      {existe ? <img src={src} alt="" /> : <div className={s.placeholder} />}
      {children}
    </div>
  );
}

/* eslint-disable @next/next/no-img-element */
import fs from "fs";
import path from "path";

// Só mostra a foto se o arquivo existir em /public
export default function Foto({ src, fade, children }: { src: string; fade: "baixo" | "ambos" | "cima"; children?: React.ReactNode }) {
  if (!src) return null;
  const existe = src.startsWith("http") || fs.existsSync(path.join(process.cwd(), "public", src));
  return (
    <div className={`foto fade-${fade}`}>
      {existe ? <img src={src} alt="" /> : <div className="placeholder" />}
      {children}
    </div>
  );
}

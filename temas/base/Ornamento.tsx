// Enfeite que separa as seções quando não existe foto para separá-las.
// Desenhado em CSS com a cor do tema — nenhuma imagem para carregar.
import type { Ornamento as TipoOrnamento } from "../tipos";
import s from "./tema.module.css";

const MARCA: Record<TipoOrnamento, string> = {
  filete: s.marcaFilete,
  losango: s.marcaLosango,
  folha: s.marcaFolha,
  ponto: s.marcaPonto,
  nenhum: "",
};

export default function Ornamento({ tipo, fim }: { tipo: TipoOrnamento; fim?: boolean }) {
  if (tipo === "nenhum") return null;
  return (
    <div className={`${s.ornamento} ${fim ? s.ornamentoFim : ""}`} aria-hidden="true">
      <span className={`${s.ornamentoMarca} ${MARCA[tipo]}`} />
    </div>
  );
}

import type { Tema } from "../tipos";
import Convite from "./Convite";
import ListaPresentes from "./ListaPresentes";
import Obrigado from "./Obrigado";
import { paleta } from "./paleta";

export const classicoRosa: Tema = {
  slug: "classico-rosa",
  nome: "Clássico rosa",
  descricao: "Elegante e romântico, com caligrafia e tons de rosa. Ideal para casamentos.",
  paleta,
  Convite,
  ListaPresentes,
  Obrigado,
};

export default classicoRosa;

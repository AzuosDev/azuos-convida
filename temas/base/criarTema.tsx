// Monta um tema a partir da sua definição: paleta, fontes, estilo do nome e
// ornamento. A estrutura das três páginas do convidado é a mesma para todos os
// temas — é isso que garante que um tema novo nasça completo e correto.
import type {
  DefinicaoTema,
  PropsConvite,
  PropsListaPresentes,
  PropsObrigado,
  Tema,
} from "../tipos";
import ConviteBase from "./Convite";
import ListaPresentesBase from "./ListaPresentes";
import ObrigadoBase from "./Obrigado";

export function criarTema(definicao: DefinicaoTema): Tema {
  const Convite = (props: PropsConvite) => <ConviteBase {...props} tema={definicao} />;
  const ListaPresentes = (props: PropsListaPresentes) => (
    <ListaPresentesBase {...props} tema={definicao} />
  );
  const Obrigado = (props: PropsObrigado) => <ObrigadoBase {...props} tema={definicao} />;

  Convite.displayName = `Convite(${definicao.slug})`;
  ListaPresentes.displayName = `ListaPresentes(${definicao.slug})`;
  Obrigado.displayName = `Obrigado(${definicao.slug})`;

  return { ...definicao, Convite, ListaPresentes, Obrigado };
}

// Contrato que todo tema do Azuos Convida precisa cumprir.
//
// Um tema é paleta + fontes + ornamento. A estrutura do convite, da lista de
// presentes e da página de obrigado é a mesma para todos e mora em `temas/base/`:
// é ela que garante que um convite recém-criado, sem foto nenhuma, já pareça um
// convite. Nenhum tema usa as cores da plataforma (`--az-*`).
import type { ComponentType } from "react";
import type { EventoView, PagamentoView, PresenteView } from "@/lib/tipos";
import type { TipoEvento } from "@/lib/tiposEvento";

export type Paleta = {
  /** Cor da festa: nomes, data, assinatura, ícones e botão cheio */
  primaria: string;
  /** A mesma cor um tom abaixo, para texto sobre o papel e hover */
  primariaEscura: string;
  /** Texto sobre a cor primária (botão cheio) */
  sobrePrimaria: string;
  /** O papel do convite */
  fundo: string;
  /** A mesa onde o papel está: fundo da página, aparece no desktop */
  fundoPagina: string;
  /** Fundo desenhado da cena, atrás do papel, em telas largas */
  cena: string;
  texto: string;
  textoSuave: string;
  /** Filete e contorno de bloco — nunca um cinza genérico */
  linha: string;
  /** Preenchimento leve de blocos e cartões */
  suave: string;
  /** Capa desenhada, usada quando o anfitrião ainda não subiu foto */
  capa: string;
};

export type Fontes = {
  /** Texto corrido do convite */
  corpo: string;
  /** Nomes, data e assinatura — a fonte que dá o tom da festa */
  destaque: string;
  /** Só o monograma, quando ele não usa a fonte de destaque (ex: serifada
   *  alta sobre nomes manuscritos). Sem valor, o monograma usa `destaque`. */
  monograma?: string;
  /** Peso da fonte de destaque. Sem valor: 400. Scripts mais encorpados
   *  (Dancing Script) pedem 600/700; as finas (Great Vibes) só têm 400. */
  pesoDestaque?: number;
};

/**
 * Como o nome dos anfitriões aparece:
 *   manuscrita — caligrafia grande (casamento, chá)
 *   grande     — a fonte de destaque em corpo alto, caixa normal
 *   caixa      — caixa alta espaçada, menor (formatura, festa, minimalista)
 */
export type EstiloNome = "manuscrita" | "grande" | "caixa";

/** Enfeite que separa as seções quando não há foto para separá-las. */
export type Ornamento = "filete" | "losango" | "folha" | "ponto" | "nenhum";

/**
 * Como as iniciais aparecem:
 *   simples     — sobre a foto de capa, na fonte de destaque (padrão)
 *   ornamentado — no papel, acima dos nomes: iniciais com "&" no meio,
 *                 volutas dos dois lados e coração embaixo, como num convite
 *                 impresso. Nesse estilo a capa não recebe monograma.
 */
export type EstiloMonograma = "simples" | "ornamentado";

export type DefinicaoTema = {
  slug: string;
  nome: string;
  descricao: string;
  /** Tipos de festa para os quais este tema é sugerido primeiro */
  tiposIndicados: TipoEvento[];
  paleta: Paleta;
  fontes: Fontes;
  estiloNome: EstiloNome;
  ornamento: Ornamento;
  /** Estilo do monograma. Sem valor: "simples". */
  monograma?: EstiloMonograma;
  /** Proporção das fotos do convite, no formato de `aspect-ratio`.
   *  Sem valor: "4 / 5" (retrato), a proporção de sempre. */
  proporcaoFoto?: string;
  /** Multiplica o corpo dos nomes. Sem valor: 1. Serve para a fonte de
   *  destaque larga não estourar a linha num nome comprido. */
  escalaNome?: number;
  /** Papel escuro: muda o esquema de cor da página e o peso das sombras */
  escuro?: boolean;
};

export type PropsConvite = {
  evento: EventoView;
  /** Prévia do anfitrião: o convite abre, mas nada que o convidado faz grava. */
  previa?: boolean;
};
export type PropsListaPresentes = { evento: EventoView; presentes: PresenteView[] };
export type PropsObrigado = {
  evento: EventoView;
  status?: string;
  /** Presente registrado nesta visita, quando a página veio do fluxo de pagamento */
  pagamento?: PagamentoView | null;
};

export type Tema = DefinicaoTema & {
  Convite: ComponentType<PropsConvite>;
  ListaPresentes: ComponentType<PropsListaPresentes>;
  Obrigado: ComponentType<PropsObrigado>;
};

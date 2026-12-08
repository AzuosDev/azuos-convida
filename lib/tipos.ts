// Formatos "prontos para a tela" entregues aos temas.
// Os temas nunca falam com o Mongoose: recebem objetos simples já formatados.
import type { ModoCartao } from "./cartao";
import type { StatusPublicacao } from "@/models/Evento";
import type { MetodoPagamento, OrigemPagamento, StatusPagamento } from "@/models/Pagamento";
import type { TipoChavePix } from "./chavePix";
import type { ModoRsvp, RsvpView } from "./rsvp";
import type { TipoEvento } from "./tiposEvento";

export type LocalView = { nome: string; mapa: string };

export type GrupoFamiliaView = { titulo: string; nomes: string[] };

export type DataView = {
  /** "22 | 10 | 2026" */
  exibicao: string;
  /** "Quinta-feira" */
  diaSemana: string;
  /** "19" ou "19h30" */
  hora: string;
  /** "22/10/2026" */
  curta: string;
  iso: string;
};

export type EventoView = {
  id: string;
  slug: string;
  tipo: TipoEvento;
  tema: string;
  /** Título usado em metadata (ex: "Casamento Talita e Kel") */
  titulo: string;
  anfitrioes: string[];
  /** "Talita e Kel" */
  nomesAnfitrioes: string;
  iniciais: string;
  /** "Convidam para o seu casamento" */
  chamada: string;
  data: DataView | null;
  /** Aniversário: idade que o aniversariante completa (0 = não informado) */
  idade: number | null;
  /** Chá de bebê: nome do bebê */
  homenageado: string;
  /** Formatura: curso e instituição */
  instituicao: string;
  localPrincipal: LocalView | null;
  localSecundario: LocalView | null;
  /** Link pronto do WhatsApp, ou null se o anfitrião não configurou */
  rsvpWhatsapp: string | null;
  /** Como este convite recebe confirmação de presença (ver lib/rsvp.ts) */
  rsvp: RsvpView;
  versiculo: string;
  versiculoRef: string;
  bencao: string;
  familia: { grupo1: GrupoFamiliaView | null; grupo2: GrupoFamiliaView | null };
  fotos: { topo: string; meio: string; final: string };
  acrescimoPercentual: number;
  valorLivre: { ativo: boolean; minimo: number };
  /** Como este evento recebe presentes (sem expor a chave Pix) */
  recebimento: RecebimentoView;
  /** WhatsApp do anfitrião, só números — para o convidado avisar do presente */
  whatsappAnfitriao: string;
};

/** O que o convite precisa saber sobre o recebimento. A chave Pix NÃO vem aqui:
 *  ela só aparece dentro do BR Code gerado no servidor, a cada presente. */
export type RecebimentoView = {
  pixAtivo: boolean;
  /** Nome que o convidado confere no app do banco antes de pagar */
  nomeRecebedor: string;
  cartao: {
    ativo: boolean;
    /** Por onde o cartão passa: link do anfitrião ou Mercado Pago dele */
    modo: ModoCartao;
    /** O link é de valor aberto: o convidado digita o valor lá */
    valorAberto: boolean;
    repassarTaxa: boolean;
    taxaPercentual: number;
  };
};

export type PresenteView = {
  id: string;
  nome: string;
  /** Valor cadastrado pelo anfitrião */
  valor: number;
  /** Valor já com o acréscimo do evento — é o que o convidado paga */
  valorExibido: number;
  imagem: string;
  cotas: number | null;
  /** Cotas ainda livres. null = presente sem cotas (ilimitado) */
  cotasRestantes: number | null;
  /** Todas as cotas já foram tomadas: o convite mostra "Presenteado" */
  esgotado: boolean;
};

/** Presente dado, para a página de obrigado. */
export type PagamentoView = {
  id: string;
  presenteNome: string;
  valor: number;
  metodo: MetodoPagamento;
  txid: string;
  convidadoNome: string;
  recado: string;
  /** Situação de verdade, lida do registro (o webhook do MP a atualiza) */
  status: StatusPagamento;
  origem: OrigemPagamento;
};

/** Conexão com o Mercado Pago, do jeito que o painel mostra.
 *  Nenhum token passa por aqui — ver lib/contaMercadoPago.ts. */
export type ConexaoMpView = {
  conectado: boolean;
  /** Id da conta no Mercado Pago, só para o anfitrião se reconhecer */
  mpUserId: string;
  /** "22/10/2026", vazio quando nunca conectou */
  conectadoEm: string;
  /** false = conta de teste (sandbox) */
  producao: boolean;
};

// ---------------------------------------------------------------------------
// Formatos usados só no painel do anfitrião.
// ---------------------------------------------------------------------------

export type PresentePainel = {
  id: string;
  nome: string;
  valor: number;
  imagem: string;
  cotas: number | null;
  ativo: boolean;
  ordem: number;
};

export type GrupoFamiliaForm = { titulo: string; nomes: string[] };

/** Estado do formulário de evento (tudo string/boolean, pronto para os inputs). */
export type FormularioEvento = {
  tipo: TipoEvento;
  titulo: string;
  anfitrioes: string[];
  iniciais: string;
  /** "2026-10-22T19:00" (horário de Brasília) */
  data: string;
  idade: string;
  homenageado: string;
  instituicao: string;
  localPrincipal: LocalView;
  localSecundario: LocalView;
  modoRsvp: ModoRsvp;
  /** "2026-10-22" (data limite para confirmar) ou "" */
  rsvpPrazo: string;
  whatsappRsvp: string;
  mensagemRsvp: string;
  versiculo: string;
  versiculoRef: string;
  bencao: string;
  familia: { grupo1: GrupoFamiliaForm; grupo2: GrupoFamiliaForm };
  fotos: { topo: string; meio: string; final: string };
  acrescimoPercentual: number;
  valorLivre: { ativo: boolean; minimo: number };
};

/** Estado do formulário da aba Recebimento. */
export type FormularioRecebimento = {
  pix: { chave: string; tipoChave: TipoChavePix; nomeRecebedor: string; cidade: string };
  cartao: { modo: ModoCartao; link: string; repassarTaxa: boolean; taxaPercentual: number };
};

/** Resumo de um evento na lista do painel. */
export type EventoResumo = {
  id: string;
  slug: string;
  tipo: TipoEvento;
  rotuloTipo: string;
  /** Slug do tema escolhido — a miniatura do cartão usa o papel dele */
  tema: string;
  titulo: string;
  nomesAnfitrioes: string;
  publicado: boolean;
  /** Situação da publicação paga (ver lib/publicacao.ts) */
  status: StatusPublicacao;
  /** Rótulo pronto do status: "Rascunho", "Aguardando pagamento"... */
  rotuloStatus: string;
  dataCurta: string;
  /** "9 de maio de 2026", vazio se ainda não tem data */
  dataLonga: string;
  /** "em 152 dias" / "é hoje" / "já passou"; vazio se não tem data */
  contagem: string;
  /** Foto do topo, quando o anfitrião já subiu uma */
  fotoTopo: string;
  totalFotos: number;
  totalPresentes: number;
};

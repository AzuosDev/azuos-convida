// Confirmação de presença (RSVP): regras compartilhadas pelo convite, pelo
// painel e pela rota pública.
//
// Sem Mongoose de propósito: este módulo é importado por componente de
// navegador. O model entra só como tipo. Quem toca o banco é a rota.
import { ErroHttp } from "./erro";
import { dataCurta, dataDoFormulario, dataParaFormulario } from "./formato";
import { normalizarTelefone, telefoneExibicao } from "./telefone";

/**
 * Por onde o convidado confirma:
 *   formulario — só o formulário dentro do convite
 *   whatsapp   — só o botão que abre a conversa com o anfitrião
 *   ambos      — os dois botões, o formulário primeiro
 */
export const MODOS_RSVP = ["formulario", "whatsapp", "ambos"] as const;
export type ModoRsvp = (typeof MODOS_RSVP)[number];

export const ROTULO_MODO_RSVP: Record<ModoRsvp, string> = {
  formulario: "Formulário no convite",
  whatsapp: "Conversa no WhatsApp",
  ambos: "Formulário e WhatsApp",
};

/** Teto de acompanhantes por confirmação — o mesmo do model. */
export const MAX_ACOMPANHANTES = 20;

export const ehModoRsvp = (valor: unknown): valor is ModoRsvp =>
  MODOS_RSVP.includes(valor as ModoRsvp);

/** Modo e prazo do evento, com os padrões de quem nunca mexeu nisso. */
export function configRsvp(doc: Record<string, any>) {
  const modo = ehModoRsvp(doc?.modoRsvp) ? doc.modoRsvp : "ambos";
  const bruto = doc?.rsvpPrazo ? new Date(doc.rsvpPrazo) : null;
  const prazo = bruto && !Number.isNaN(bruto.getTime()) ? bruto : null;
  return { modo, prazo };
}

/** O prazo já passou? Sem prazo, o convite recebe confirmação até o fim. */
export const rsvpEncerrado = (prazo: Date | null, agora = new Date()) =>
  Boolean(prazo && prazo.getTime() < agora.getTime());

/** A data limite guardada é sempre o fim do dia escolhido (horário de Brasília). */
export function prazoDoFormulario(valor: unknown): Date | null {
  const texto = String(valor ?? "").trim().slice(0, 10);
  if (!texto) return null;
  const data = dataDoFormulario(`${texto}T23:59`);
  if (!data) throw new ErroHttp(400, "Data limite da confirmação inválida.");
  return data;
}

/** Date -> "2026-10-22" para preencher o <input type="date"> do editor. */
export const prazoParaFormulario = (data: Date | string | null | undefined) =>
  dataParaFormulario(data).slice(0, 10);

/** O que o convite precisa saber sobre a confirmação de presença. */
export type RsvpView = {
  /** O formulário dentro do convite está disponível */
  formulario: boolean;
  /** O botão do WhatsApp aparece (o link em si é `rsvpWhatsapp`) */
  whatsapp: boolean;
  /** "22/10/2026", vazio quando o anfitrião não pôs prazo */
  prazo: string;
  /** O prazo passou: ninguém mais confirma, por nenhum dos dois caminhos */
  encerrado: boolean;
};

export function montarRsvpView(doc: Record<string, any>, temWhatsapp: boolean): RsvpView {
  const { modo, prazo } = configRsvp(doc);
  const encerrado = rsvpEncerrado(prazo);
  return {
    formulario: !encerrado && modo !== "whatsapp",
    whatsapp: !encerrado && modo !== "formulario" && temWhatsapp,
    prazo: prazo ? dataCurta(prazo) : "",
    encerrado,
  };
}

// ---------------------------------------------------------------------------
// O que o convidado manda
// ---------------------------------------------------------------------------

/** Valida e limpa a resposta do convidado. Nada aqui confia no navegador. */
export function normalizarConfirmacao(corpo: Record<string, unknown>) {
  const nome = String(corpo.nome ?? "").trim().slice(0, 80);
  if (nome.length < 2) throw new ErroHttp(400, "Informe seu nome.");

  const vai = corpo.vai !== false;
  const telefone = normalizarTelefone(corpo.telefone, true);

  const acompanhantes = (corpo.acompanhantes ?? {}) as Record<string, unknown>;
  const bruta = Number(acompanhantes.quantidade);
  // Quem não vem não leva ninguém: a contagem de pessoas tem de fechar.
  const quantidade = !vai
    ? 0
    : Math.min(MAX_ACOMPANHANTES, Math.max(0, Number.isFinite(bruta) ? Math.round(bruta) : 0));

  const lista = Array.isArray(acompanhantes.nomes)
    ? acompanhantes.nomes
    : String(acompanhantes.nomes ?? "").split(/[\n;,]/);
  const nomes = lista
    .map((n) => String(n ?? "").trim().slice(0, 60))
    .filter(Boolean)
    .slice(0, quantidade);

  return {
    nome,
    telefone,
    vai,
    acompanhantes: { quantidade, nomes },
    mensagem: String(corpo.mensagem ?? "").trim().slice(0, 300),
  };
}

// ---------------------------------------------------------------------------
// Seção Confirmações do painel
// ---------------------------------------------------------------------------

export type ConfirmacaoPainel = {
  id: string;
  nome: string;
  /** "(88) 99640-6673" */
  telefone: string;
  /** Só números, para montar o link do WhatsApp */
  telefoneBruto: string;
  vai: boolean;
  acompanhantes: number;
  nomesAcompanhantes: string[];
  /** Quem confirmou + acompanhantes (0 quando não vem) */
  pessoas: number;
  mensagem: string;
  /** "22/10/2026" */
  quando: string;
};

export function confirmacaoPainel(doc: Record<string, any>): ConfirmacaoPainel {
  const vai = doc.vai !== false;
  const acompanhantes = Math.max(0, Number(doc.acompanhantes?.quantidade ?? 0));
  const telefoneBruto = String(doc.telefone ?? "");
  return {
    id: String(doc._id),
    nome: String(doc.nome ?? ""),
    telefone: telefoneExibicao(telefoneBruto),
    telefoneBruto,
    vai,
    acompanhantes,
    nomesAcompanhantes: (doc.acompanhantes?.nomes ?? []).map((n: unknown) => String(n)),
    pessoas: vai ? 1 + acompanhantes : 0,
    mensagem: String(doc.mensagem ?? ""),
    quando: doc.createdAt ? dataCurta(new Date(doc.createdAt)) : "",
  };
}

export type TotaisConfirmacoes = {
  /** Quantas respostas disseram "vou" */
  vaoQtd: number;
  /** Soma das pessoas dessas respostas (quem confirmou + acompanhantes) */
  pessoas: number;
  naoVaoQtd: number;
};

export function totaisConfirmacoes(lista: ConfirmacaoPainel[]): TotaisConfirmacoes {
  const vao = lista.filter((c) => c.vai);
  return {
    vaoQtd: vao.length,
    pessoas: vao.reduce((total, c) => total + c.pessoas, 0),
    naoVaoQtd: lista.length - vao.length,
  };
}

// Publicação paga por evento.
//
// Modelo do produto: criar e editar o convite é grátis; PUBLICAR é pago, uma
// vez por festa. Nesta fase não há gateway: o anfitrião paga no Pix da Azuos,
// manda o comprovante no WhatsApp e um admin confirma — ver lib/cobranca.ts,
// que isola isso atrás de `ProvedorCobranca` para o Mercado Pago entrar depois
// sem refazer o fluxo.
//
// Regra única de quem está no ar: `conviteNoAr()`. A coluna `publicado` do
// model Evento é só o espelho dela, mantido por `sincronizarEspelho()`.
import { conectar } from "./db";
import { brl, dataLonga } from "./formato";
import { buscarPlano, listarPlanos, type ChavePlano, type PlanoView } from "./planos";
import { TIPOS, type TipoEvento } from "./tiposEvento";
import Evento, { type StatusPublicacao } from "@/models/Evento";

export type { StatusPublicacao };

/** Como cada situação aparece para o anfitrião. */
export const ROTULO_STATUS: Record<StatusPublicacao, string> = {
  rascunho: "Rascunho",
  aguardando_pagamento: "Aguardando pagamento",
  publicado: "Publicado",
  expirado: "Fora do ar",
};

type DocPublicacao = {
  statusPublicacao?: unknown;
  publicado?: unknown;
  bloqueado?: unknown;
  expiraEm?: unknown;
};

/**
 * Situação de verdade do evento, já considerando a validade.
 * Eventos criados antes desta fase não têm `statusPublicacao`: para eles
 * vale o antigo `publicado`.
 */
export function situacaoDoEvento(doc: DocPublicacao): StatusPublicacao {
  const bruto = String(doc.statusPublicacao ?? "") as StatusPublicacao;
  const status: StatusPublicacao = bruto || (doc.publicado ? "publicado" : "rascunho");

  if (status === "publicado" && venceu(doc.expiraEm)) return "expirado";
  return status;
}

function venceu(expiraEm: unknown) {
  if (!expiraEm) return false;
  const data = new Date(expiraEm as string);
  return !Number.isNaN(data.getTime()) && data.getTime() < Date.now();
}

/** O link público responde? Publicado, dentro da validade e não bloqueado. */
export function conviteNoAr(doc: DocPublicacao) {
  return situacaoDoEvento(doc) === "publicado" && !doc.bloqueado;
}

/** Mantém a coluna `publicado` igual ao que o público vê. */
export function sincronizarEspelho(evento: {
  statusPublicacao?: unknown;
  bloqueado?: unknown;
  expiraEm?: unknown;
  publicado?: boolean;
}) {
  evento.publicado = conviteNoAr(evento);
  return evento;
}

/** Validade do convite: data do evento + os dias configurados no admin. */
export function calcularExpiraEm(dataEvento: Date | string | null | undefined, diasAposEvento: number) {
  const dias = Number.isFinite(diasAposEvento) ? Math.max(1, Math.round(diasAposEvento)) : 30;
  const base = dataEvento ? new Date(dataEvento) : null;
  const inicio = base && !Number.isNaN(base.getTime()) ? base : new Date();
  return new Date(inicio.getTime() + dias * 86400000);
}

/** Dias que faltam para o convite sair do ar (negativo = já saiu). */
export function diasDeValidade(expiraEm: Date | string | null | undefined) {
  if (!expiraEm) return null;
  const data = new Date(expiraEm);
  if (Number.isNaN(data.getTime())) return null;
  return Math.ceil((data.getTime() - Date.now()) / 86400000);
}

/**
 * Qual plano o tipo de festa contrata. Vale o plano pago ativo mais barato que
 * atende o tipo; se nenhum atender, cai no plano grátis (publicação sem custo).
 */
export async function planoDaFesta(tipo: TipoEvento): Promise<PlanoView> {
  const planos = (await listarPlanos()).filter((p) => p.ativo);

  // Preço ainda não definido entra na fila: é o plano que serve o tipo, só sem
  // valor. Quem barra a publicação é lib/cobranca — nunca um número inventado.
  const pagos = planos
    .filter((p) => p.preco === null || p.preco > 0)
    .filter((p) => p.tiposEvento.length === 0 || p.tiposEvento.includes(tipo))
    .sort((a, b) => (a.preco ?? Infinity) - (b.preco ?? Infinity));

  return pagos[0] ?? (await buscarPlano("gratis"));
}

/** Plano já contratado pelo evento, ou o que o tipo dele contrataria hoje. */
export async function planoDoEvento(doc: {
  tipo: TipoEvento;
  planoContratado?: unknown;
}): Promise<PlanoView> {
  const chave = String(doc.planoContratado ?? "") as ChavePlano;
  if (chave) {
    const planos = await listarPlanos();
    const achado = planos.find((p) => p.chave === chave);
    if (achado) return achado;
  }
  return planoDaFesta(doc.tipo);
}

const ALFABETO = "ACDEFGHJKLMNPQRTUVWXY34679";

/** Código curto e legível ao telefone: AZ-4F7K. Confere que ainda não existe. */
export async function gerarCodigoPedido(): Promise<string> {
  await conectar();
  for (let tentativa = 0; tentativa < 8; tentativa++) {
    let sufixo = "";
    for (let i = 0; i < 4; i++)
      sufixo += ALFABETO[Math.floor(Math.random() * ALFABETO.length)];
    const codigo = `AZ-${sufixo}`;
    if (!(await Evento.exists({ codigoPedido: codigo }))) return codigo;
  }
  // Improvável: cai no tempo, que é único na prática.
  return `AZ-${Date.now().toString(36).toUpperCase().slice(-5)}`;
}

/** Mensagem pronta que o anfitrião manda no WhatsApp da Azuos com o comprovante. */
export function mensagemComprovante({
  codigoPedido,
  titulo,
  tipo,
  plano,
  valor,
  url,
}: {
  codigoPedido: string;
  titulo: string;
  tipo: TipoEvento;
  plano: string;
  valor: number;
  url: string;
}) {
  return [
    "Olá! Quero publicar meu convite no Azuos Convida 🎉",
    `Pedido: ${codigoPedido}`,
    `Evento: ${titulo} (${TIPOS[tipo].rotulo})`,
    `Plano: ${plano} — ${brl(valor)}`,
    `Link: ${url}`,
    "Segue o comprovante:",
  ].join("\n");
}

/** Mensagem que o admin manda ao anfitrião ao abrir a conversa do pedido. */
export function mensagemAdminParaAnfitriao({
  nome,
  codigoPedido,
  titulo,
}: {
  nome: string;
  codigoPedido: string;
  titulo: string;
}) {
  const primeiro = (nome || "").split(" ")[0];
  return [
    `Olá${primeiro ? `, ${primeiro}` : ""}! Aqui é a equipe da Azuos Convida 🎉`,
    `Estou com o seu pedido ${codigoPedido} (${titulo}).`,
    "Pode me enviar o comprovante do Pix para eu publicar o convite?",
  ].join("\n");
}

/** Texto curto da validade, para o painel: "no ar até 21 de novembro de 2026". */
export function textoValidade(expiraEm: Date | string | null | undefined) {
  if (!expiraEm) return "";
  const data = new Date(expiraEm);
  if (Number.isNaN(data.getTime())) return "";
  return dataLonga(data);
}

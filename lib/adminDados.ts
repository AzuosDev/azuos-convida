// Consultas de leitura do painel admin. Tudo agregado no Mongo — as telas
// recebem números prontos.
//
// O que ainda não existe no banco: confirmação de presença (hoje o RSVP sai
// pelo WhatsApp do anfitrião) e presente pago (os webhooks do Mercado Pago
// entram na Fase 3). Os campos abaixo já estão previstos com `null`, e a tela
// mostra "entra na Fase 3" em vez de inventar um número.
import { conectar } from "./db";
import { FUSO } from "./formato";
import Cobranca from "@/models/Cobranca";
import Evento from "@/models/Evento";
import Presente from "@/models/Presente";
import Usuario from "@/models/Usuario";

export type ResumoAdmin = {
  anfitrioes: number;
  anfitrioesBloqueados: number;
  admins: number;
  eventos: number;
  publicados: number;
  rascunhos: number;
  eventosBloqueados: number;
  presentes: number;
  /** Soma dos valores cadastrados nas listas (não é dinheiro recebido) */
  valorEmListas: number;
  /** Ainda sem fonte no banco — ver comentário no topo do arquivo */
  confirmacoesPresenca: number | null;
  presentesConfirmados: number | null;
  valorMovimentado: number | null;
};

export async function resumoAdmin(): Promise<ResumoAdmin> {
  await conectar();

  const [
    anfitrioes,
    anfitrioesBloqueados,
    admins,
    eventos,
    publicados,
    eventosBloqueados,
    presentes,
    somaListas,
  ] = await Promise.all([
    Usuario.countDocuments({ papel: "anfitriao" }),
    Usuario.countDocuments({ papel: "anfitriao", bloqueado: true }),
    Usuario.countDocuments({ papel: "admin" }),
    Evento.countDocuments({}),
    Evento.countDocuments({ publicado: true, bloqueado: { $ne: true } }),
    Evento.countDocuments({ bloqueado: true }),
    Presente.countDocuments({}),
    Presente.aggregate<{ total: number }>([
      { $match: { ativo: true } },
      { $group: { _id: null, total: { $sum: "$valor" } } },
    ]),
  ]);

  return {
    anfitrioes,
    anfitrioesBloqueados,
    admins,
    eventos,
    publicados,
    rascunhos: eventos - publicados - eventosBloqueados,
    eventosBloqueados,
    presentes,
    valorEmListas: Number(somaListas[0]?.total ?? 0),
    confirmacoesPresenca: null,
    presentesConfirmados: null,
    valorMovimentado: null,
  };
}

export type PontoMes = { chave: string; rotulo: string; usuarios: number; eventos: number };

const MESES_CURTOS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/** Cadastros e eventos criados por mês, nos últimos `meses` meses. */
export async function cadastrosPorMes(meses = 12): Promise<PontoMes[]> {
  await conectar();

  const agora = new Date();
  const inicio = new Date(Date.UTC(agora.getUTCFullYear(), agora.getUTCMonth() - (meses - 1), 1));

  const agrupar = (colecao: typeof Usuario | typeof Evento) =>
    colecao.aggregate<{ _id: string; total: number }>([
      { $match: { createdAt: { $gte: inicio } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m", date: "$createdAt", timezone: FUSO } },
          total: { $sum: 1 },
        },
      },
    ]);

  const [porUsuario, porEvento] = await Promise.all([agrupar(Usuario), agrupar(Evento)]);
  const mapaUsuarios = new Map(porUsuario.map((p) => [p._id, p.total]));
  const mapaEventos = new Map(porEvento.map((p) => [p._id, p.total]));

  const pontos: PontoMes[] = [];
  for (let i = 0; i < meses; i++) {
    const data = new Date(Date.UTC(inicio.getUTCFullYear(), inicio.getUTCMonth() + i, 1));
    const chave = `${data.getUTCFullYear()}-${String(data.getUTCMonth() + 1).padStart(2, "0")}`;
    pontos.push({
      chave,
      rotulo: MESES_CURTOS[data.getUTCMonth()],
      usuarios: mapaUsuarios.get(chave) ?? 0,
      eventos: mapaEventos.get(chave) ?? 0,
    });
  }
  return pontos;
}

/** Deixa o que a pessoa digitou seguro dentro de um $regex do Mongo. */
export function escaparRegex(texto: string) {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Página pedida na URL (?pagina=2), sempre >= 1. */
export function paginaDaUrl(valor: string | undefined) {
  const n = Number(valor);
  return Number.isFinite(n) && n > 1 ? Math.floor(n) : 1;
}

export const POR_PAGINA = 40;

// ---------------------------------------------------------------------------
// Financeiro: receita da publicação (model Cobranca).
// Só cobrança "pago" entra na receita — recusada virou "cancelada" e fica no
// histórico, sem somar.
// ---------------------------------------------------------------------------

export type ReceitaMes = { chave: string; rotulo: string; total: number; pedidos: number };
export type ReceitaPlano = { plano: string; nome: string; total: number; pedidos: number };

export type ResumoFinanceiro = {
  /** Soma de tudo que já foi confirmado */
  receitaTotal: number;
  /** Receita do mês corrente */
  receitaMes: number;
  pedidosPagos: number;
  pedidosAguardando: number;
  /** Quanto está parado na fila esperando pagamento */
  valorAguardando: number;
  cortesias: number;
  porMes: ReceitaMes[];
  porPlano: ReceitaPlano[];
};

export async function resumoFinanceiro(meses = 12): Promise<ResumoFinanceiro> {
  await conectar();

  const agora = new Date();
  const inicio = new Date(Date.UTC(agora.getUTCFullYear(), agora.getUTCMonth() - (meses - 1), 1));

  const [total, aguardando, cortesias, mensal, planos] = await Promise.all([
    Cobranca.aggregate<{ total: number; pedidos: number }>([
      { $match: { status: "pago" } },
      { $group: { _id: null, total: { $sum: "$valor" }, pedidos: { $sum: 1 } } },
    ]),
    Cobranca.aggregate<{ total: number; pedidos: number }>([
      { $match: { status: "aguardando" } },
      { $group: { _id: null, total: { $sum: "$valor" }, pedidos: { $sum: 1 } } },
    ]),
    Cobranca.countDocuments({ status: "pago", forma: { $in: ["cortesia", "gratuito"] } }),
    Cobranca.aggregate<{ _id: string; total: number; pedidos: number }>([
      { $match: { status: "pago", confirmadoEm: { $gte: inicio } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m", date: "$confirmadoEm", timezone: FUSO } },
          total: { $sum: "$valor" },
          pedidos: { $sum: 1 },
        },
      },
    ]),
    Cobranca.aggregate<{ _id: string; nome: string; total: number; pedidos: number }>([
      { $match: { status: "pago" } },
      {
        $group: {
          _id: "$plano",
          nome: { $first: "$planoNome" },
          total: { $sum: "$valor" },
          pedidos: { $sum: 1 },
        },
      },
      { $sort: { total: -1 } },
    ]),
  ]);

  const mapaMes = new Map(mensal.map((m) => [m._id, m]));
  const porMes: ReceitaMes[] = [];
  for (let i = 0; i < meses; i++) {
    const data = new Date(Date.UTC(inicio.getUTCFullYear(), inicio.getUTCMonth() + i, 1));
    const chave = `${data.getUTCFullYear()}-${String(data.getUTCMonth() + 1).padStart(2, "0")}`;
    const ponto = mapaMes.get(chave);
    porMes.push({
      chave,
      rotulo: MESES_CURTOS[data.getUTCMonth()],
      total: Number(ponto?.total ?? 0),
      pedidos: Number(ponto?.pedidos ?? 0),
    });
  }

  const chaveMesAtual = `${agora.getUTCFullYear()}-${String(agora.getUTCMonth() + 1).padStart(2, "0")}`;

  return {
    receitaTotal: Number(total[0]?.total ?? 0),
    receitaMes: Number(mapaMes.get(chaveMesAtual)?.total ?? 0),
    pedidosPagos: Number(total[0]?.pedidos ?? 0),
    pedidosAguardando: Number(aguardando[0]?.pedidos ?? 0),
    valorAguardando: Number(aguardando[0]?.total ?? 0),
    cortesias,
    porMes,
    porPlano: planos.map((p) => ({
      plano: String(p._id),
      nome: String(p.nome || p._id),
      total: Number(p.total),
      pedidos: Number(p.pedidos),
    })),
  };
}

/** Quantos pedidos estão esperando a Azuos — vira o contador do menu admin. */
export async function pedidosAguardando(): Promise<number> {
  await conectar();
  return Evento.countDocuments({ statusPublicacao: "aguardando_pagamento" });
}

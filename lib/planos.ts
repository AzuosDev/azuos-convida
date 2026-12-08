// Planos e limites do Azuos Convida.
//
// Os valores moram no banco (model ConfigPlano) e são editados em /admin/planos.
// Este arquivo é a única porta de entrada: a landing, as regras de limite e o
// admin leem daqui. Os PADROES abaixo só semeiam a coleção na primeira leitura
// (com $setOnInsert) — depois disso, quem manda é o que o admin salvou.
import { conectar } from "./db";
import { brl } from "./formato";
import type { TipoEvento } from "./tiposEvento";
import ConfigPlano, { CHAVES_PLANO, type ChavePlano } from "@/models/ConfigPlano";
import type { Plano } from "@/models/Usuario";

export type { ChavePlano };
export { CHAVES_PLANO };

export type LimitesPlano = {
  /** Festas publicadas ao mesmo tempo. null = ilimitado */
  eventosAtivos: number | null;
  /** Presentes por festa. null = ilimitado */
  presentes: number | null;
  /** Temas liberados. null = todos */
  temas: number | null;
  /** Pode dividir o presente em cotas */
  cotas: boolean;
};

export type PlanoView = {
  chave: ChavePlano;
  nome: string;
  /** Preço por evento. 0 = grátis; null = ainda não definido no banco. */
  preco: number | null;
  resumo: string;
  tiposEvento: TipoEvento[];
  limites: LimitesPlano;
  taxaPercentual: number;
  ordem: number;
  destaque: boolean;
  ativo: boolean;
};

/**
 * Semente dos planos: nome, limites e para que tipo de festa cada um serve.
 * O PREÇO não vem daqui — preço é decisão comercial e só existe depois que o
 * admin digita em /admin/planos. Até lá, `preco` é null e a landing escreve
 * "Preço a definir" em vez de um número de exemplo.
 */
export const PLANOS_PADRAO: PlanoView[] = [
  {
    chave: "gratis",
    nome: "Grátis",
    preco: 0,
    resumo: "Para montar, mostrar e publicar a sua festa.",
    tiposEvento: [],
    limites: { eventosAtivos: 1, presentes: 15, temas: 1, cotas: false },
    taxaPercentual: 0,
    ordem: 1,
    destaque: false,
    ativo: true,
  },
  {
    chave: "festa",
    nome: "Festa",
    preco: null,
    resumo: "Aniversário, chá de bebê, chá de panela e festa.",
    tiposEvento: ["aniversario", "cha-de-bebe", "cha-de-panela", "festa"],
    limites: { eventosAtivos: 1, presentes: 40, temas: null, cotas: true },
    taxaPercentual: 0,
    ordem: 2,
    destaque: true,
    ativo: true,
  },
  {
    chave: "casamento",
    nome: "Casamento",
    preco: null,
    resumo: "Casamento, 15 anos e formatura, com lista completa.",
    tiposEvento: ["casamento", "formatura"],
    limites: { eventosAtivos: null, presentes: null, temas: null, cotas: true },
    taxaPercentual: 0,
    ordem: 3,
    destaque: false,
    ativo: true,
  },
];

const PADRAO_POR_CHAVE = new Map(PLANOS_PADRAO.map((p) => [p.chave, p]));

function numeroOuNulo(valor: unknown): number | null {
  if (valor === null || valor === undefined || valor === "") return null;
  const n = Number(valor);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : null;
}

/** Preço gravado no banco. Diferente dos limites, aqui 0 é um valor (grátis). */
function precoOuNulo(valor: unknown): number | null {
  if (valor === null || valor === undefined || valor === "") return null;
  const n = Number(valor);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 100) / 100;
}

function montarPlano(doc: Record<string, any>): PlanoView {
  const chave = String(doc.chave) as ChavePlano;
  const padrao = PADRAO_POR_CHAVE.get(chave) ?? PLANOS_PADRAO[0];
  return {
    chave,
    nome: String(doc.nome ?? padrao.nome),
    preco: precoOuNulo(doc.preco),
    resumo: String(doc.resumo ?? ""),
    tiposEvento: (doc.tiposEvento ?? []).map(String) as TipoEvento[],
    limites: {
      eventosAtivos: numeroOuNulo(doc.limites?.eventosAtivos),
      presentes: numeroOuNulo(doc.limites?.presentes),
      temas: numeroOuNulo(doc.limites?.temas),
      cotas: Boolean(doc.limites?.cotas),
    },
    taxaPercentual: Number(doc.taxaPercentual ?? 0),
    ordem: Number(doc.ordem ?? padrao.ordem),
    destaque: Boolean(doc.destaque),
    ativo: Boolean(doc.ativo),
  };
}

/**
 * Semeia a coleção na primeira leitura. Nunca sobrescreve o que o admin editou.
 * A contagem vem antes do bulkWrite de propósito: `limitesDaConta` é chamado em
 * toda publicação e em todo presente criado, e isso não pode virar escrita.
 */
async function garantirPlanos() {
  await conectar();
  if ((await ConfigPlano.estimatedDocumentCount()) >= PLANOS_PADRAO.length) return;

  await ConfigPlano.bulkWrite(
    PLANOS_PADRAO.map((plano) => ({
      updateOne: {
        filter: { chave: plano.chave },
        update: { $setOnInsert: plano },
        upsert: true,
      },
    }))
  );
}

/** Todos os planos, na ordem definida no admin. Nunca quebra a tela: cai nos padrões. */
export async function listarPlanos(): Promise<PlanoView[]> {
  try {
    await garantirPlanos();
    const docs = await ConfigPlano.find({}).sort({ ordem: 1 }).lean();
    if (!docs.length) return PLANOS_PADRAO;
    return docs.map((d) => montarPlano(d as Record<string, any>));
  } catch (erro) {
    console.error("Planos:", erro);
    return PLANOS_PADRAO;
  }
}

export async function buscarPlano(chave: ChavePlano): Promise<PlanoView> {
  const planos = await listarPlanos();
  return planos.find((p) => p.chave === chave) ?? PADRAO_POR_CHAVE.get(chave) ?? PLANOS_PADRAO[0];
}

/**
 * De que plano do catálogo vêm os limites de uma conta.
 * A conta tem plano "gratis" ou "pro" (models/Usuario). "pro" é quem já pagou
 * uma festa, então recebe os limites do plano pago mais completo — hoje,
 * "casamento". Quando a cobrança por evento entrar (fase do Mercado Pago),
 * cada evento passa a guardar a chave do plano que foi pago.
 */
export function chaveDoPlanoDaConta(plano: Plano): ChavePlano {
  return plano === "pro" ? "casamento" : "gratis";
}

/** Limites valendo para a conta. Usado por toda rota que impõe limite. */
export async function limitesDaConta(plano: Plano): Promise<LimitesPlano> {
  const config = await buscarPlano(chaveDoPlanoDaConta(plano));
  return config.limites;
}

/**
 * Lista de temas que a conta pode escolher, a partir dos temas registrados.
 * `emUso` é o tema que a festa já tem: ele continua disponível mesmo fora do
 * limite, porque foi a plataforma que o deu como padrão do tipo de festa.
 */
export function temasPermitidos(todos: string[], limites: LimitesPlano, emUso?: string) {
  if (limites.temas === null) return todos;
  const liberados = todos.slice(0, Math.max(1, limites.temas));
  if (emUso && todos.includes(emUso) && !liberados.includes(emUso)) liberados.push(emUso);
  return liberados;
}

/** O plano já tem preço definido pela Azuos? */
export function precoDefinido(plano: { preco: number | null }) {
  return plano.preco !== null;
}

/**
 * Como o preço aparece na tela. Sem preço no banco não existe número: a frase
 * é "Preço a definir" — a mesma do protótipo aprovado, nunca um valor de
 * exemplo. Com preço, é o valor formatado (0 incluído: "R$ 0,00" é grátis).
 */
export function textoPreco(preco: number | null) {
  return preco === null ? "Preço a definir" : brl(preco);
}

/** "Até 15 presentes" / "Presentes ilimitados" — texto curto para a landing. */
export function textoLimite(valor: number | null, singular: string, plural: string) {
  if (valor === null) return `${plural} ilimitados`;
  if (valor === 1) return `1 ${singular}`;
  return `Até ${valor} ${plural}`;
}

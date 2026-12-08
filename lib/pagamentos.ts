// Presentes recebidos: registro da intenção do convidado e cotas.
//
// Vizinhos deste arquivo: lib/recebimento.ts (configuração de Pix e cartão do
// evento) e lib/recebidos.ts (formatos da tela do anfitrião). Os dois não
// tocam o banco; este toca.
//
// Regra que não muda: a Azuos não fica com o dinheiro do presente. Ele vai do
// convidado para o anfitrião por um de dois caminhos:
//
//   origem "direto"      — Pix na chave dele, ou link de cartão dele. Ninguém
//                          mais vê o extrato: o convidado DECLARA ("Já fiz o
//                          Pix") e o anfitrião CONFIRMA na aba Recebidos.
//   origem "mercadopago" — Checkout Pro na conta dele. Nasce "pendente" e o
//                          webhook confirma sozinho.
//
// O valor é sempre resolvido no servidor, a partir do presente no banco:
// nada de preço vindo do navegador.
import { Types } from "mongoose";
import { valorNoCartao, type ConfigCartao } from "./cartao";
import { contaMpConectada } from "./contaMercadoPago";
import { conectar } from "./db";
import { ErroHttp } from "./erro";
import { valorComAcrescimo } from "./formato";
import { MINUTOS_CHECKOUT } from "./mercadopago";
import { gerarPixCopiaECola } from "./pix";
import { planoDoEvento } from "./publicacao";
import { configRecebimento, pixAtivo, type ConfigRecebimento } from "./recebimento";
import Pagamento, { type MetodoPagamento, type OrigemPagamento, type StatusPagamento } from "@/models/Pagamento";
import type { TipoEvento } from "./tiposEvento";

// ---------------------------------------------------------------------------
// Configuração de recebimento, com a conta do Mercado Pago resolvida
// ---------------------------------------------------------------------------

/**
 * Configuração de recebimento do evento pronta para decidir: igual à de
 * lib/recebimento.ts, mas com `cartao.contaConectada` preenchido.
 *
 * Só consulta a conta do anfitrião quando o evento escolheu o modo
 * "mercadopago" — o convite que recebe por Pix não paga por essa leitura.
 */
export async function configRecebimentoDoEvento(
  doc: Record<string, any>
): Promise<ConfigRecebimento> {
  const config = configRecebimento(doc);
  if (config.cartao.modo === "mercadopago")
    config.cartao.contaConectada = await contaMpConectada(String(doc?.anfitriaoId ?? ""));
  return config;
}

// ---------------------------------------------------------------------------
// Comissão da plataforma
// ---------------------------------------------------------------------------

/** Comissão em reais a partir do percentual do plano, arredondada ao centavo. */
export function valorDaComissao(valor: number, percentual: number) {
  const pct = Math.max(0, Number(percentual) || 0);
  if (!pct || !Number.isFinite(valor) || valor <= 0) return 0;
  return Math.round(valor * pct) / 100;
}

/**
 * Quanto a Azuos retém deste presente (`marketplace_fee` do Checkout Pro).
 *
 * Vem do plano da festa, editável em /admin/planos — hoje todos os planos
 * estão com 0%, ou seja o anfitrião recebe o valor inteiro. Só vale no modo
 * "mercadopago": no Pix direto e no link do anfitrião a Azuos não tem como
 * (nem por onde) reter nada.
 */
export async function comissaoDoPresente(
  evento: { tipo: TipoEvento; planoContratado?: unknown },
  valor: number
) {
  const plano = await planoDoEvento(evento);
  return valorDaComissao(valor, plano.taxaPercentual);
}

// ---------------------------------------------------------------------------
// Pix do presente
// ---------------------------------------------------------------------------

/** BR Code do presente, pronto para o copia e cola e para o QR code. */
export function pixDoPresente(config: ConfigRecebimento, valor: number, txid: string) {
  if (!pixAtivo(config)) return "";
  return gerarPixCopiaECola({
    chave: config.pix.chave,
    nomeRecebedor: config.pix.nomeRecebedor,
    cidade: config.pix.cidade,
    valor,
    txid,
  });
}

// ---------------------------------------------------------------------------
// Cotas
// ---------------------------------------------------------------------------

/**
 * Filtro do que ocupa cota. Cancelado nunca conta; e o checkout do Mercado
 * Pago que ficou "pendente" além do prazo da cobrança devolve a cota sozinho —
 * senão o convidado que abriu o checkout e desistiu travaria a última cota
 * para sempre. O prazo é o mesmo que expira a preferência no MP.
 */
function filtroDeCota() {
  const limite = new Date(Date.now() - MINUTOS_CHECKOUT * 60 * 1000);
  return {
    status: { $ne: "cancelado" as const },
    $or: [{ status: { $ne: "pendente" as const } }, { createdAt: { $gte: limite } }],
  };
}

/**
 * Cotas já tomadas por presente.
 * Reservar já no "informado" (ou no "pendente") evita duas pessoas pagarem a
 * mesma cota enquanto o pagamento não se resolve; cancelar devolve na hora.
 */
export async function cotasReservadas(eventoId: string): Promise<Map<string, number>> {
  await conectar();
  const linhas = await Pagamento.aggregate<{ _id: Types.ObjectId | null; total: number }>([
    {
      $match: {
        eventoId: new Types.ObjectId(eventoId),
        presenteId: { $ne: null },
        ...filtroDeCota(),
      },
    },
    { $group: { _id: "$presenteId", total: { $sum: 1 } } },
  ]);
  return new Map(linhas.map((l) => [String(l._id), Number(l.total)]));
}

/** Cotas tomadas de um presente só. */
export async function cotasDoPresente(presenteId: string) {
  await conectar();
  return Pagamento.countDocuments({ presenteId, ...filtroDeCota() });
}

// ---------------------------------------------------------------------------
// Registro da intenção do convidado
// ---------------------------------------------------------------------------

/** txid do Pix: id curto do próprio registro, só letras e números (12 chars). */
function txidDoId(id: Types.ObjectId) {
  return `PX${id.toHexString().slice(-10)}`.toUpperCase();
}

export type NovoPagamento = {
  eventoId: string;
  /** null = presente de valor livre */
  presenteId: string | null;
  presenteNome: string;
  convidadoNome: string;
  recado: string;
  valor: number;
  metodo: MetodoPagamento;
  /** "direto" (Pix/link do anfitrião) ou "mercadopago" (Checkout Pro) */
  origem?: OrigemPagamento;
  /** "informado" no caminho direto; "pendente" quando há cobrança de verdade */
  status?: StatusPagamento;
  /** Comissão da Azuos retida no checkout, em reais */
  taxaPlataforma?: number;
};

/**
 * Cria o registro do presente. O `_id` é gerado antes da escrita porque o txid
 * sai dele — é esse código que o anfitrião procura no extrato.
 */
export async function registrarPagamento(
  dados: NovoPagamento
): Promise<{ id: string; txid: string }> {
  await conectar();

  const taxaPlataforma = Math.max(0, Number(dados.taxaPlataforma ?? 0));
  const campos = {
    ...dados,
    origem: dados.origem ?? "direto",
    status: dados.status ?? "informado",
    taxaPlataforma,
    // Expectativa do que chega ao anfitrião. O webhook do Mercado Pago
    // substitui pelo líquido de verdade quando o pagamento é aprovado.
    valorLiquido: Math.round((dados.valor - taxaPlataforma) * 100) / 100,
  };

  for (let tentativa = 0; tentativa < 3; tentativa++) {
    const _id = new Types.ObjectId();
    const txid = txidDoId(_id);
    try {
      const doc = new Pagamento({ ...campos, txid });
      // O id é definido antes de salvar porque o txid sai dele.
      doc._id = _id as unknown as string;
      await doc.save();
      return { id: String(doc._id), txid };
    } catch (erro) {
      // Colisão de txid (praticamente impossível): sorteia outro id.
      const codigo = (erro as { code?: number })?.code;
      if (codigo !== 11000 || tentativa === 2) throw erro;
    }
  }
  throw new ErroHttp(500, "Não foi possível registrar o presente. Tente de novo.");
}

/** Desfaz o registro quando a cobrança não chegou a abrir: sem isto a cota
 *  ficaria reservada por uma hora por causa de um erro do gateway. */
export async function cancelarPagamento(pagamentoId: string) {
  await conectar();
  await Pagamento.updateOne(
    { _id: pagamentoId },
    { $set: { status: "cancelado", canceladoEm: new Date() } }
  );
}

/** Guarda a preferência criada no Mercado Pago, para rastrear a cobrança. */
export async function anotarPreferencia(pagamentoId: string, preferenciaId: string) {
  if (!preferenciaId) return;
  await conectar();
  await Pagamento.updateOne({ _id: pagamentoId }, { $set: { mpPreferenceId: preferenciaId } });
}

/** Valor final do presente para o método escolhido. */
export function valorFinal(
  valorBase: number,
  acrescimoPercentual: number,
  metodo: MetodoPagamento,
  cartao: ConfigCartao
) {
  const comAcrescimo = valorComAcrescimo(valorBase, acrescimoPercentual);
  return metodo === "cartao" ? valorNoCartao(comAcrescimo, cartao) : comAcrescimo;
}

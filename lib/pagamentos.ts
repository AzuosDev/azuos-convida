// Presentes recebidos: registro da intenção do convidado e cotas.
//
// Vizinhos deste arquivo: lib/recebimento.ts (configuração de Pix e cartão do
// evento) e lib/recebidos.ts (formatos da tela do anfitrião). Os dois não
// tocam o banco; este toca.
//
// Regra da fase: a Azuos não intermedia o dinheiro. O Pix vai direto para a
// chave do anfitrião e o cartão é um link dele. Logo, ninguém sabe se o
// pagamento entrou — o convidado DECLARA ("Já fiz o Pix") e o anfitrião
// CONFIRMA olhando o extrato, pelo valor, pelo nome e pelo txid.
//
// O valor é sempre resolvido no servidor, a partir do presente no banco:
// nada de preço vindo do navegador.
import { Types } from "mongoose";
import { valorNoCartao, type ConfigCartao } from "./cartao";
import { conectar } from "./db";
import { ErroHttp } from "./erro";
import { valorComAcrescimo } from "./formato";
import { gerarPixCopiaECola } from "./pix";
import { pixAtivo, type ConfigRecebimento } from "./recebimento";
import Pagamento, { type MetodoPagamento } from "@/models/Pagamento";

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
 * Cotas já tomadas por presente: tudo que não foi cancelado conta.
 * Reservar no "informado" evita duas pessoas pagarem a mesma cota enquanto o
 * anfitrião não confere o extrato; cancelar devolve a cota na hora.
 */
export async function cotasReservadas(eventoId: string): Promise<Map<string, number>> {
  await conectar();
  const linhas = await Pagamento.aggregate<{ _id: Types.ObjectId | null; total: number }>([
    {
      $match: {
        eventoId: new Types.ObjectId(eventoId),
        status: { $ne: "cancelado" },
        presenteId: { $ne: null },
      },
    },
    { $group: { _id: "$presenteId", total: { $sum: 1 } } },
  ]);
  return new Map(linhas.map((l) => [String(l._id), Number(l.total)]));
}

/** Cotas tomadas de um presente só. */
export async function cotasDoPresente(presenteId: string) {
  await conectar();
  return Pagamento.countDocuments({ presenteId, status: { $ne: "cancelado" } });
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
};

/**
 * Cria o registro do presente. O `_id` é gerado antes da escrita porque o txid
 * sai dele — é esse código que o anfitrião procura no extrato.
 */
export async function registrarPagamento(
  dados: NovoPagamento
): Promise<{ id: string; txid: string }> {
  await conectar();

  for (let tentativa = 0; tentativa < 3; tentativa++) {
    const _id = new Types.ObjectId();
    const txid = txidDoId(_id);
    try {
      const doc = new Pagamento({ ...dados, status: "informado", txid });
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

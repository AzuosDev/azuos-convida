// Edição de um plano do catálogo (model ConfigPlano). Só admin.
// Tudo que entra aqui é validado: estes números viram limite de verdade.
import { NextResponse } from "next/server";
import { exigirAdmin, registrarLog } from "@/lib/admin";
import { conectar } from "@/lib/db";
import { ErroHttp } from "@/lib/erro";
import { executar } from "@/lib/painel";
import { CHAVES_PLANO, type ChavePlano } from "@/lib/planos";
import { ehTipoEvento } from "@/lib/tiposEvento";
import ConfigPlano from "@/models/ConfigPlano";

type Contexto = { params: { chave: string } };

/** Limite: número inteiro >= 1, ou null (vazio = ilimitado). */
function limite(valor: unknown, maximo: number) {
  const texto = String(valor ?? "").trim();
  if (!texto) return null;
  const n = Number(texto);
  if (!Number.isFinite(n) || n < 1 || n > maximo)
    throw new ErroHttp(400, `Use um número entre 1 e ${maximo}, ou deixe vazio para ilimitado.`);
  return Math.floor(n);
}

/** Preço por evento: número >= 0, ou null (vazio = preço ainda a definir). */
function preco(valor: unknown) {
  const texto = String(valor ?? "").trim().replace(",", ".");
  if (!texto) return null;
  const n = Number(texto);
  if (!Number.isFinite(n) || n < 0 || n > 100000)
    throw new ErroHttp(400, "O preço precisa ficar entre 0 e 100000, ou vazio para a definir.");
  return Math.round(n * 100) / 100;
}

function numero(valor: unknown, maximo: number, nome: string) {
  const n = Number(String(valor ?? "").replace(",", "."));
  if (!Number.isFinite(n) || n < 0 || n > maximo)
    throw new ErroHttp(400, `${nome} precisa ficar entre 0 e ${maximo}.`);
  return Math.round(n * 100) / 100;
}

export async function PATCH(req: Request, { params }: Contexto) {
  return executar(async () => {
    const admin = await exigirAdmin();

    const chave = params.chave as ChavePlano;
    if (!(CHAVES_PLANO as readonly string[]).includes(chave))
      throw new ErroHttp(404, "Plano não encontrado.");

    const corpo = (await req.json().catch(() => ({}))) as Record<string, any>;

    const nome = String(corpo.nome ?? "").trim().slice(0, 40);
    if (nome.length < 2) throw new ErroHttp(400, "Dê um nome ao plano.");

    const limites = (corpo.limites ?? {}) as Record<string, unknown>;
    const dados = {
      nome,
      preco: preco(corpo.preco),
      resumo: String(corpo.resumo ?? "").trim().slice(0, 140),
      tiposEvento: (Array.isArray(corpo.tiposEvento) ? corpo.tiposEvento : []).filter(ehTipoEvento),
      limites: {
        eventosAtivos: limite(limites.eventosAtivos, 500),
        presentes: limite(limites.presentes, 500),
        temas: limite(limites.temas, 100),
        cotas: Boolean(limites.cotas),
      },
      taxaPercentual: numero(corpo.taxaPercentual, 30, "A taxa"),
      destaque: Boolean(corpo.destaque),
      ativo: Boolean(corpo.ativo),
    };

    await conectar();
    const salvo = await ConfigPlano.findOneAndUpdate(
      { chave },
      { $set: dados, $setOnInsert: { chave } },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
    );

    await registrarLog(
      admin,
      "editar-plano",
      `plano:${chave}`,
      dados.nome,
      `${dados.preco === null ? "preço a definir" : `R$ ${dados.preco} por evento`} · taxa ${dados.taxaPercentual}% · ${
        dados.limites.presentes === null ? "presentes ilimitados" : `${dados.limites.presentes} presentes`
      }`
    );

    return NextResponse.json({ ok: true, plano: salvo?.chave });
  });
}

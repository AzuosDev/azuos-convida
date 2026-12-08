// Ajustes gerais da plataforma (model ConfigGeral), editáveis em /admin/ajustes.
//
// Mesmo padrão de lib/planos.ts: os PADROES abaixo só servem de ponto de
// partida (e aceitam valor do ambiente, útil no primeiro deploy); depois disso
// quem manda é o que o admin salvou.
import { conectar } from "./db";
import ConfigGeral from "@/models/ConfigGeral";
import { apenasNumeros } from "./telefone";

export type ConfigGeralView = {
  /** WhatsApp da Azuos, só números com DDI */
  whatsappAzuos: string;
  chavePixAzuos: string;
  nomeRecebedor: string;
  cidade: string;
  prazoPublicacaoHoras: number;
  diasAposEvento: number;
};

export const CONFIG_PADRAO: ConfigGeralView = {
  whatsappAzuos: apenasNumeros(process.env.WHATSAPP_AZUOS ?? ""),
  chavePixAzuos: String(process.env.PIX_AZUOS ?? "").trim(),
  nomeRecebedor: String(process.env.PIX_NOME_RECEBEDOR ?? "Azuos Dev").trim(),
  cidade: String(process.env.PIX_CIDADE ?? "Fortaleza").trim(),
  prazoPublicacaoHoras: 12,
  diasAposEvento: 30,
};

function montar(doc: Record<string, any> | null): ConfigGeralView {
  if (!doc) return CONFIG_PADRAO;
  return {
    whatsappAzuos: apenasNumeros(doc.whatsappAzuos ?? CONFIG_PADRAO.whatsappAzuos),
    chavePixAzuos: String(doc.chavePixAzuos ?? CONFIG_PADRAO.chavePixAzuos).trim(),
    nomeRecebedor: String(doc.nomeRecebedor ?? CONFIG_PADRAO.nomeRecebedor).trim(),
    cidade: String(doc.cidade ?? CONFIG_PADRAO.cidade).trim(),
    prazoPublicacaoHoras: Number(doc.prazoPublicacaoHoras ?? CONFIG_PADRAO.prazoPublicacaoHoras),
    diasAposEvento: Number(doc.diasAposEvento ?? CONFIG_PADRAO.diasAposEvento),
  };
}

/** Ajustes valendo agora. Nunca quebra a tela: cai nos padrões. */
export async function lerConfigGeral(): Promise<ConfigGeralView> {
  try {
    await conectar();
    const doc = await ConfigGeral.findOne({ chave: "geral" }).lean();
    return montar(doc as Record<string, any> | null);
  } catch (erro) {
    console.error("ConfigGeral:", erro);
    return CONFIG_PADRAO;
  }
}

/** Salva os ajustes (upsert do único documento). Usado só pelo admin. */
export async function salvarConfigGeral(dados: ConfigGeralView) {
  await conectar();
  await ConfigGeral.findOneAndUpdate(
    { chave: "geral" },
    { $set: dados, $setOnInsert: { chave: "geral" } },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
  );
  return dados;
}

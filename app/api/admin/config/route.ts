// Ajustes gerais da plataforma (WhatsApp e Pix da Azuos, prazos). Só admin.
// Tudo que é mostrado ao anfitrião na hora de publicar sai daqui.
import { NextResponse } from "next/server";
import { exigirAdmin, registrarLog } from "@/lib/admin";
import { lerConfigGeral, salvarConfigGeral } from "@/lib/configGeral";
import { ErroHttp } from "@/lib/erro";
import { executar } from "@/lib/painel";
import { normalizarTelefone } from "@/lib/telefone";

const texto = (valor: unknown, maximo: number) => String(valor ?? "").trim().slice(0, maximo);

function inteiro(valor: unknown, minimo: number, maximo: number, nome: string) {
  const n = Math.round(Number(valor));
  if (!Number.isFinite(n) || n < minimo || n > maximo)
    throw new ErroHttp(400, `${nome} deve ficar entre ${minimo} e ${maximo}.`);
  return n;
}

export async function PATCH(req: Request) {
  return executar(async () => {
    const admin = await exigirAdmin();
    const corpo = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const atual = await lerConfigGeral();

    const dados = {
      whatsappAzuos: normalizarTelefone(corpo.whatsappAzuos ?? atual.whatsappAzuos, true),
      chavePixAzuos: texto(corpo.chavePixAzuos ?? atual.chavePixAzuos, 140),
      nomeRecebedor: texto(corpo.nomeRecebedor ?? atual.nomeRecebedor, 25),
      cidade: texto(corpo.cidade ?? atual.cidade, 15),
      prazoPublicacaoHoras: inteiro(
        corpo.prazoPublicacaoHoras ?? atual.prazoPublicacaoHoras,
        1,
        240,
        "O prazo de publicação"
      ),
      diasAposEvento: inteiro(
        corpo.diasAposEvento ?? atual.diasAposEvento,
        1,
        730,
        "A validade depois da festa"
      ),
    };

    // Nome e cidade entram no BR Code do Pix: sem eles o QR code não é gerado.
    if (!dados.nomeRecebedor) throw new ErroHttp(400, "Informe o nome do recebedor do Pix.");
    if (!dados.cidade) throw new ErroHttp(400, "Informe a cidade do recebedor do Pix.");

    await salvarConfigGeral(dados);
    await registrarLog(
      admin,
      "editar-ajustes",
      "config:geral",
      "Ajustes da plataforma",
      `prazo ${dados.prazoPublicacaoHoras}h · validade ${dados.diasAposEvento} dias`
    );

    return NextResponse.json({ ok: true, config: dados });
  });
}

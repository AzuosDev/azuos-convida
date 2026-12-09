// Espelho das fotos do convite no nosso domínio — existe só para a exportação.
// Quando o anfitrião baixa o convite em PNG/PDF, o desenho é feito num canvas;
// foto servida por outro domínio (o Vercel Blob) sai em branco, porque o
// navegador não deixa ler os pixels dela. Aqui os bytes voltam pelo endereço da
// própria plataforma, e o canvas passa a enxergá-los.
//
// A rota é fechada: precisa de sessão e só aceita endereço do Blob — assim ela
// não vira um buscador de URL arbitrária hospedado no nosso servidor.
import { NextResponse } from "next/server";
import { ErroHttp } from "@/lib/erro";
import { executar, exigirUsuario } from "@/lib/painel";

const HOST_PERMITIDO = /(^|\.)blob\.vercel-storage\.com$/;
const TIPOS_ACEITOS = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"];

export async function GET(req: Request) {
  return executar(async () => {
    await exigirUsuario();

    const endereco = new URL(req.url).searchParams.get("u") ?? "";
    let alvo: URL;
    try {
      alvo = new URL(endereco);
    } catch {
      throw new ErroHttp(400, "Endereço de foto inválido.");
    }
    if (alvo.protocol !== "https:" || !HOST_PERMITIDO.test(alvo.hostname))
      throw new ErroHttp(400, "Só dá para espelhar fotos hospedadas no Vercel Blob.");

    const resposta = await fetch(alvo, { cache: "no-store" });
    if (!resposta.ok || !resposta.body)
      throw new ErroHttp(502, "Não foi possível ler a foto do convite.");

    const tipo = (resposta.headers.get("content-type") ?? "").split(";")[0].trim();
    if (!TIPOS_ACEITOS.includes(tipo)) throw new ErroHttp(415, "O endereço não é de uma imagem.");

    return new NextResponse(resposta.body, {
      headers: { "content-type": tipo, "cache-control": "private, max-age=300" },
    });
  });
}

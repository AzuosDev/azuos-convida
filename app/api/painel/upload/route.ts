// Upload de fotos para o Vercel Blob.
// O navegador já envia a imagem comprimida (máx. 1600px, JPEG 80%) — ver lib/imagem.ts.
import { put } from "@vercel/blob";
import { NextResponse } from "next/server";
import { ErroHttp } from "@/lib/erro";
import { executar, exigirUsuario } from "@/lib/painel";

const TIPOS_ACEITOS = ["image/jpeg", "image/png", "image/webp"];
const TAMANHO_MAXIMO = 4 * 1024 * 1024;

export async function POST(req: Request) {
  return executar(async () => {
    const usuario = await exigirUsuario();

    if (!process.env.BLOB_READ_WRITE_TOKEN)
      throw new ErroHttp(500, "Upload não configurado: falta BLOB_READ_WRITE_TOKEN.");

    const formulario = await req.formData();
    const arquivo = formulario.get("arquivo");
    if (!(arquivo instanceof File) || !arquivo.size)
      throw new ErroHttp(400, "Nenhuma imagem foi enviada.");
    if (!TIPOS_ACEITOS.includes(arquivo.type))
      throw new ErroHttp(400, "Envie uma imagem JPEG, PNG ou WebP.");
    if (arquivo.size > TAMANHO_MAXIMO)
      throw new ErroHttp(400, "Imagem muito grande. O limite é 4 MB.");

    const extensao = arquivo.type === "image/png" ? "png" : arquivo.type === "image/webp" ? "webp" : "jpg";

    // O que o Blob recusa (token de outro store, token revogado, store fora do
    // projeto) volta com o motivo dele, em vez do "erro inesperado" genérico:
    // sem isso a causa só aparece nos Runtime Logs da Vercel.
    let blob;
    try {
      blob = await put(`eventos/${usuario.id}/foto.${extensao}`, arquivo, {
        access: "public",
        addRandomSuffix: true,
        contentType: arquivo.type,
      });
    } catch (e) {
      console.error("Blob:", e);
      const motivo = e instanceof Error ? e.message.replace(/^Vercel Blob: /, "") : "";
      throw new ErroHttp(502, `O Vercel Blob recusou a foto${motivo ? `: ${motivo}` : "."}`);
    }

    return NextResponse.json({ url: blob.url });
  });
}

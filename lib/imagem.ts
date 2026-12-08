// Compressão da foto no navegador antes de subir para o Vercel Blob.
// Evita mandar 8 MB de celular: reduz para 1600px no maior lado e JPEG 80%.
export const LADO_MAXIMO = 1600;
export const QUALIDADE = 0.8;

async function carregar(arquivo: File): Promise<ImageBitmap | HTMLImageElement> {
  if (typeof createImageBitmap === "function") return createImageBitmap(arquivo);

  const url = URL.createObjectURL(arquivo);
  try {
    return await new Promise<HTMLImageElement>((ok, falhou) => {
      const img = new Image();
      img.onload = () => ok(img);
      img.onerror = () => falhou(new Error("Não foi possível abrir a imagem."));
      img.src = url;
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function comprimirImagem(arquivo: File): Promise<File> {
  if (!arquivo.type.startsWith("image/")) throw new Error("Escolha um arquivo de imagem.");

  const imagem = await carregar(arquivo);
  const largura = "width" in imagem ? imagem.width : 0;
  const altura = "height" in imagem ? imagem.height : 0;
  const escala = Math.min(1, LADO_MAXIMO / Math.max(largura, altura, 1));

  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(largura * escala));
  canvas.height = Math.max(1, Math.round(altura * escala));

  const contexto = canvas.getContext("2d");
  if (!contexto) throw new Error("Não foi possível processar a imagem.");
  contexto.drawImage(imagem, 0, 0, canvas.width, canvas.height);
  if ("close" in imagem) imagem.close();

  const blob = await new Promise<Blob | null>((ok) =>
    canvas.toBlob(ok, "image/jpeg", QUALIDADE)
  );
  if (!blob) throw new Error("Não foi possível processar a imagem.");

  const nome = arquivo.name.replace(/\.[^.]+$/, "") || "foto";
  return new File([blob], `${nome}.jpg`, { type: "image/jpeg" });
}

/** Comprime e envia; devolve a URL pública da foto. */
export async function enviarFoto(arquivo: File): Promise<string> {
  const comprimida = await comprimirImagem(arquivo);
  const formulario = new FormData();
  formulario.append("arquivo", comprimida);

  const resposta = await fetch("/api/painel/upload", { method: "POST", body: formulario });
  const dados = (await resposta.json().catch(() => ({}))) as { url?: string; erro?: string };
  if (!resposta.ok || !dados.url) throw new Error(dados.erro || "Falha ao enviar a foto.");
  return dados.url;
}

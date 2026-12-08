// Checa se o endereço do convite está livre. Só para quem está logado.
import { NextResponse } from "next/server";
import { executar, exigirUsuario } from "@/lib/painel";
import { slugDisponivel, validarSlug } from "@/lib/slug";

// Depende da sessão (cookies), então nunca é renderizada no build.
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  return executar(async () => {
    await exigirUsuario();
    const { searchParams } = new URL(req.url);
    const slug = String(searchParams.get("slug") ?? "").trim().toLowerCase();
    const eventoId = searchParams.get("eventoId") ?? undefined;

    const erro = validarSlug(slug);
    if (erro) return NextResponse.json({ disponivel: false, erro });

    const disponivel = await slugDisponivel(slug, eventoId || undefined);
    return NextResponse.json({
      disponivel,
      erro: disponivel ? null : "Este endereço já está em uso.",
    });
  });
}

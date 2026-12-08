// Primeira trava das áreas internas.
//   /painel/*  -> precisa estar logado (quem não está vai para /entrar)
//   /admin/*   -> precisa ser admin (para os outros a rota não existe: 404)
// Cada página e cada rota de API confere de novo no servidor — este arquivo
// roda no Edge e só vê o que está no JWT.
import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "./auth.config";

const { auth } = NextAuth(authConfig);

export default auth((req) => {
  const { nextUrl } = req;
  const usuario = req.auth?.user;

  if (nextUrl.pathname.startsWith("/admin")) {
    // Rewrite, não redirect: a URL continua a mesma e a resposta é 404.
    if (usuario?.papel !== "admin")
      return NextResponse.rewrite(new URL("/nao-encontrado", nextUrl));
    return NextResponse.next();
  }

  if (!usuario) {
    const entrar = new URL("/entrar", nextUrl);
    entrar.searchParams.set("callbackUrl", nextUrl.pathname);
    return NextResponse.redirect(entrar);
  }

  return NextResponse.next();
});

export const config = { matcher: ["/painel/:path*", "/admin/:path*"] };

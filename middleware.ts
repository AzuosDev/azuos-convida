// Protege o painel do anfitrião. Quem não está logado vai para /entrar.
import NextAuth from "next-auth";
import { authConfig } from "./auth.config";

export const { auth: middleware } = NextAuth(authConfig);

export const config = { matcher: ["/painel/:path*"] };

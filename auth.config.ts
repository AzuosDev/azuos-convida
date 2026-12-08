// Configuração compartilhada entre o middleware (Edge) e o servidor (Node).
// Aqui não entra nada de Mongoose/bcrypt: o middleware roda no Edge Runtime.
import type { NextAuthConfig } from "next-auth";
import Google from "next-auth/providers/google";
import type { Plano } from "@/models/Usuario";

/** O botão "Entrar com Google" só aparece quando as credenciais estão configuradas. */
export const googleAtivo = Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET);

export const authConfig = {
  trustHost: true,
  session: { strategy: "jwt" },
  pages: { signIn: "/entrar" },
  providers: googleAtivo ? [Google] : [],
  callbacks: {
    /** Usado pelo middleware: protege tudo que casar com o matcher. */
    authorized({ auth }) {
      return Boolean(auth?.user);
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = String(token.sub ?? "");
        session.user.plano = (token.plano as Plano) ?? "gratis";
      }
      return session;
    },
  },
} satisfies NextAuthConfig;

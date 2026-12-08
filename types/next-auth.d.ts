// Campos próprios do Azuos Convida na sessão e no JWT.
import type { Plano } from "@/models/Usuario";
import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: { id: string; plano: Plano } & DefaultSession["user"];
  }

  interface User {
    plano?: Plano;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    plano?: Plano;
  }
}

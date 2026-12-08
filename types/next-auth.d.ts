// Campos próprios do Azuos Convida na sessão e no JWT.
import type { Papel, Plano } from "@/models/Usuario";
import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: { id: string; plano: Plano; papel: Papel } & DefaultSession["user"];
  }

  interface User {
    plano?: Plano;
    papel?: Papel;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    plano?: Plano;
    papel?: Papel;
  }
}

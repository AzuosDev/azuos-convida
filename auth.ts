// Auth.js (NextAuth v5) — Google e e-mail/senha, sessão em JWT.
//
// Não usamos o adaptador oficial do MongoDB: ele exige o driver `mongodb@^6`
// e o mongoose 9 traz o `~7.9` (conflito de peer dependency). Os usuários são
// gravados pelo próprio model Usuario, então o banco segue com um único driver
// e os campos em pt-BR. A vinculação de contas pelo e-mail é feita abaixo.
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { authConfig } from "./auth.config";
import { conectar } from "@/lib/db";
import { conferirSenha } from "@/lib/senha";
import Usuario from "@/models/Usuario";

/** Cria ou atualiza o usuário que entrou pelo Google e devolve o documento. */
async function sincronizarGoogle(email: string, nome: string, imagem: string) {
  await conectar();
  return Usuario.findOneAndUpdate(
    { email },
    {
      $set: { imagem },
      $setOnInsert: {
        nome: nome || email.split("@")[0],
        email,
        senhaHash: "",
        plano: "gratis",
        papel: "anfitriao",
      },
      $addToSet: { provedores: "google" },
    },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
  );
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    ...authConfig.providers,
    Credentials({
      name: "E-mail e senha",
      credentials: {
        email: { label: "E-mail", type: "email" },
        senha: { label: "Senha", type: "password" },
      },
      async authorize(dados) {
        const email = String(dados?.email ?? "").trim().toLowerCase();
        const senha = String(dados?.senha ?? "");
        if (!email || !senha) return null;

        await conectar();
        const usuario = await Usuario.findOne({ email }).lean();
        if (!usuario) return null;
        if (!(await conferirSenha(senha, usuario.senhaHash))) return null;
        // Conta bloqueada pelo admin não entra.
        if (usuario.bloqueado) return null;

        return {
          id: String(usuario._id),
          name: usuario.nome,
          email: usuario.email,
          image: usuario.imagem || null,
          plano: usuario.plano,
          papel: usuario.papel,
        };
      },
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    /** Conta bloqueada pelo admin não entra nem pelo Google. */
    async signIn({ user, account }) {
      if (account?.provider !== "google") return true;
      const email = String(user?.email ?? "").toLowerCase();
      if (!email) return false;
      await conectar();
      const conta = await Usuario.findOne({ email }).select("bloqueado").lean();
      return !conta?.bloqueado;
    },
    async jwt({ token, user, account }) {
      // Login pelo Google: o id do token passa a ser o _id do nosso Usuario.
      if (account?.provider === "google" && token.email) {
        const doc = await sincronizarGoogle(
          String(token.email).toLowerCase(),
          String(token.name ?? ""),
          String(token.picture ?? "")
        );
        if (doc) {
          token.sub = String(doc._id);
          token.name = doc.nome;
          token.plano = doc.plano;
          token.papel = doc.papel;
        }
        return token;
      }
      if (user) {
        token.sub = String(user.id);
        token.plano = user.plano ?? "gratis";
        token.papel = user.papel ?? "anfitriao";
      }
      return token;
    },
  },
});

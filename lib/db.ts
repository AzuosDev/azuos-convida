// Conexão com o MongoDB em cache — padrão serverless (Vercel).
// Em funções serverless o módulo é reaproveitado entre invocações, então
// guardamos a conexão no globalThis para não abrir uma por requisição.
import mongoose from "mongoose";

type CacheMongoose = {
  conexao: typeof mongoose | null;
  promessa: Promise<typeof mongoose> | null;
};

const globalComCache = globalThis as typeof globalThis & {
  _azuosMongoose?: CacheMongoose;
};

const cache: CacheMongoose =
  globalComCache._azuosMongoose ??
  (globalComCache._azuosMongoose = { conexao: null, promessa: null });

export async function conectar() {
  if (cache.conexao) return cache.conexao;

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error(
      "MONGODB_URI não configurada. Defina a variável no .env.local (local) ou no painel da Vercel."
    );
  }

  if (!cache.promessa) {
    cache.promessa = mongoose
      .connect(uri, {
        bufferCommands: false,
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 10000,
      })
      .catch((erro) => {
        // Permite nova tentativa na próxima requisição
        cache.promessa = null;
        throw erro;
      });
  }

  cache.conexao = await cache.promessa;
  return cache.conexao;
}

export async function desconectar() {
  if (cache.conexao) await cache.conexao.disconnect();
  cache.conexao = null;
  cache.promessa = null;
}

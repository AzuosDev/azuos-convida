// Hash de senha com bcrypt. Nunca guardamos a senha em texto puro.
import bcrypt from "bcryptjs";

export const MINIMO_SENHA = 8;

export async function criarHash(senha: string) {
  return bcrypt.hash(senha, 10);
}

export async function conferirSenha(senha: string, hash: string | undefined | null) {
  if (!hash) return false;
  return bcrypt.compare(senha, hash);
}

/** Erro legível quando a senha é curta demais; null quando está ok. */
export function validarSenha(senha: string) {
  if (senha.length < MINIMO_SENHA) return `A senha precisa ter ao menos ${MINIMO_SENHA} caracteres.`;
  return null;
}

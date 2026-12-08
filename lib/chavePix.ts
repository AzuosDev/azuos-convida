// Chave Pix do anfitrião: normalização e validação por tipo.
//
// O dinheiro do presente vai direto para a conta do anfitrião, sem gateway e
// sem passar pela Azuos. Por isso a chave é validada com rigor aqui: uma chave
// errada não dá erro em lugar nenhum — o convidado simplesmente paga para
// outra pessoa (ou o app do banco recusa o QR e o presente se perde).
//
// Guardamos a chave já no formato que o BR Code exige:
//   cpf/cnpj   -> só dígitos             (12345678909)
//   telefone   -> +55 + DDD + número     (+5588996406673)
//   email      -> minúsculo              (eu@exemplo.com)
//   aleatoria  -> UUID minúsculo         (123e4567-e12b-12d1-a456-426655440000)
import { ErroHttp } from "./erro";

export const TIPOS_CHAVE_PIX = ["cpf", "cnpj", "email", "telefone", "aleatoria"] as const;
export type TipoChavePix = (typeof TIPOS_CHAVE_PIX)[number];

export function ehTipoChavePix(valor: unknown): valor is TipoChavePix {
  return TIPOS_CHAVE_PIX.includes(valor as TipoChavePix);
}

export const ROTULO_CHAVE_PIX: Record<TipoChavePix, string> = {
  cpf: "CPF",
  cnpj: "CNPJ",
  email: "E-mail",
  telefone: "Celular",
  aleatoria: "Chave aleatória",
};

/** O que mostrar no campo do painel como exemplo de cada tipo. */
export const EXEMPLO_CHAVE_PIX: Record<TipoChavePix, string> = {
  cpf: "123.456.789-09",
  cnpj: "12.345.678/0001-95",
  email: "voce@exemplo.com",
  telefone: "(88) 99640-6673",
  aleatoria: "123e4567-e12b-12d1-a456-426655440000",
};

const numeros = (valor: unknown) => String(valor ?? "").replace(/\D/g, "");

/** Dígito verificador do CPF/CNPJ: soma ponderada, módulo 11. */
function digitoModulo11(base: string, pesos: number[]) {
  const soma = pesos.reduce((total, peso, i) => total + Number(base[i]) * peso, 0);
  const resto = (soma * 10) % 11;
  return resto === 10 ? 0 : resto;
}

/** CPF com os dois dígitos verificadores conferidos. */
export function cpfValido(valor: unknown) {
  const n = numeros(valor);
  if (n.length !== 11) return false;
  // 11111111111 passa na conta do módulo 11, mas não é CPF de ninguém.
  if (/^(\d)\1{10}$/.test(n)) return false;
  const d1 = digitoModulo11(n, [10, 9, 8, 7, 6, 5, 4, 3, 2]);
  const d2 = digitoModulo11(n, [11, 10, 9, 8, 7, 6, 5, 4, 3, 2]);
  return d1 === Number(n[9]) && d2 === Number(n[10]);
}

/** CNPJ com os dois dígitos verificadores conferidos. */
export function cnpjValido(valor: unknown) {
  const n = numeros(valor);
  if (n.length !== 14) return false;
  if (/^(\d)\1{13}$/.test(n)) return false;
  const pesos1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const pesos2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const resto = (base: string, pesos: number[]) => {
    const soma = pesos.reduce((total, peso, i) => total + Number(base[i]) * peso, 0);
    const r = soma % 11;
    return r < 2 ? 0 : 11 - r;
  };
  return resto(n, pesos1) === Number(n[12]) && resto(n, pesos2) === Number(n[13]);
}

const EMAIL = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/**
 * Devolve a chave pronta para o BR Code, ou lança ErroHttp com a mensagem que
 * o anfitrião lê no painel.
 */
export function normalizarChavePix(tipo: TipoChavePix, valor: unknown): string {
  const bruto = String(valor ?? "").trim();

  if (tipo === "cpf") {
    if (!cpfValido(bruto)) throw new ErroHttp(400, "CPF inválido. Confira os números da chave Pix.");
    return numeros(bruto);
  }

  if (tipo === "cnpj") {
    if (!cnpjValido(bruto)) throw new ErroHttp(400, "CNPJ inválido. Confira os números da chave Pix.");
    return numeros(bruto);
  }

  if (tipo === "telefone") {
    const n = numeros(bruto);
    // Quem digita "(88) 99640-6673" ganha o 55 na frente.
    const completo = n.length === 10 || n.length === 11 ? `55${n}` : n;
    // 55 + DDD (11 a 99) + celular de 9 dígitos começando em 9, ou fixo de 8
    // começando em 2-5. Sem isto, um número estrangeiro de 11 dígitos passaria
    // como se fosse brasileiro.
    if (!/^55[1-9][1-9](9\d{8}|[2-5]\d{7})$/.test(completo))
      throw new ErroHttp(400, "Celular inválido. Use DDD + número (ex: 88 99640-6673).");
    return `+${completo}`;
  }

  if (tipo === "email") {
    const email = bruto.toLowerCase();
    // 77 é o limite do campo de e-mail na chave Pix.
    if (!EMAIL.test(email) || email.length > 77)
      throw new ErroHttp(400, "E-mail inválido na chave Pix.");
    return email;
  }

  const uuid = bruto.toLowerCase();
  if (!UUID.test(uuid))
    throw new ErroHttp(
      400,
      "Chave aleatória inválida. Copie do app do banco (36 caracteres, com hífens)."
    );
  return uuid;
}

/** Versão curta para a tela, sem expor a chave inteira. */
export function chavePixExibicao(tipo: TipoChavePix, chave: string) {
  const valor = String(chave ?? "").trim();
  if (!valor) return "";

  if (tipo === "cpf") return `•••.•••.${valor.slice(6, 9)}-${valor.slice(9)}`;
  if (tipo === "cnpj") return `••.•••.${valor.slice(5, 8)}/${valor.slice(8, 12)}-${valor.slice(12)}`;
  if (tipo === "telefone") return `+55 •••• ${valor.slice(-4)}`;
  if (tipo === "email") {
    const [usuario, dominio] = valor.split("@");
    return `${usuario.slice(0, 2)}•••@${dominio ?? ""}`;
  }
  return `${valor.slice(0, 8)}•••${valor.slice(-4)}`;
}

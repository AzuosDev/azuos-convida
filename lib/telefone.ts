// Telefone/WhatsApp em pt-BR: guardamos só números, sempre com DDI.
import { ErroHttp } from "./erro";

export const apenasNumeros = (valor: unknown) => String(valor ?? "").replace(/\D/g, "");

/**
 * Normaliza o que a pessoa digitou para o formato do WhatsApp (DDI + DDD +
 * número). Quem digita "(88) 99640-6673" ganha o 55 na frente.
 */
export function normalizarTelefone(valor: unknown, obrigatorio = false): string {
  const numeros = apenasNumeros(valor);

  if (!numeros) {
    if (obrigatorio) throw new ErroHttp(400, "Informe seu WhatsApp com DDD.");
    return "";
  }

  // 10 ou 11 dígitos = número brasileiro sem DDI.
  const completo = numeros.length === 10 || numeros.length === 11 ? `55${numeros}` : numeros;

  if (completo.length < 12 || completo.length > 15)
    throw new ErroHttp(400, "WhatsApp inválido. Use DDD + número (ex: 88 99640-6673).");

  return completo;
}

/** "5588996406673" -> "(88) 99640-6673" */
export function telefoneExibicao(valor: string) {
  const n = apenasNumeros(valor);
  if (!n) return "";
  const sem55 = n.startsWith("55") ? n.slice(2) : n;
  if (sem55.length < 10) return n;
  const ddd = sem55.slice(0, 2);
  const resto = sem55.slice(2);
  const meio = resto.length > 8 ? resto.slice(0, 5) : resto.slice(0, 4);
  return `(${ddd}) ${meio}-${resto.slice(meio.length)}`;
}

/** Link do WhatsApp com a mensagem pronta. Vazio quando não há número. */
export function linkWhatsapp(telefone: string, mensagem = "") {
  const n = apenasNumeros(telefone);
  if (!n) return "";
  return `https://wa.me/${n}${mensagem ? `?text=${encodeURIComponent(mensagem)}` : ""}`;
}

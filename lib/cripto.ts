// Segredos guardados no banco: AES-256-GCM com a chave em ENCRYPTION_KEY.
//
// Quem usa isto hoje são os tokens do Mercado Pago do anfitrião (ver
// lib/contaMercadoPago.ts): com eles a Azuos cria cobranças na conta dele, o
// que é poder demais para ficar em texto puro numa coleção do Mongo.
//
// O GCM entrega também autenticação: se alguém mexer no texto cifrado, a
// abertura falha em vez de devolver lixo.
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

/** Marca do formato, para um dia poder trocar o algoritmo sem perder o que já
 *  está salvo: "v1:iv:tag:dados", tudo em base64. */
const VERSAO = "v1";

/**
 * Chave de 32 bytes a partir de ENCRYPTION_KEY. Aceita:
 *   - 64 caracteres hexadecimais (`openssl rand -hex 32`)
 *   - base64 que abre em 32 bytes  (`openssl rand -base64 32`)
 *   - qualquer outro texto: vira SHA-256 do que foi informado
 * O último caso existe para não travar o dev que digitou uma frase, mas em
 * produção use uma das duas primeiras formas.
 */
function chave(): Buffer {
  const bruto = String(process.env.ENCRYPTION_KEY ?? "").trim();
  if (!bruto) throw new Error("ENCRYPTION_KEY não configurada.");

  if (/^[0-9a-f]{64}$/i.test(bruto)) return Buffer.from(bruto, "hex");

  const base64 = Buffer.from(bruto, "base64");
  if (base64.length === 32) return base64;

  return createHash("sha256").update(bruto, "utf8").digest();
}

/** Dá para criptografar neste ambiente? (as rotas avisam em vez de explodir) */
export function criptoPronto() {
  try {
    chave();
    return true;
  } catch {
    return false;
  }
}

/** Texto -> "v1:iv:tag:dados". Vazio continua vazio. */
export function criptografar(texto: string): string {
  if (!texto) return "";
  const iv = randomBytes(12);
  const cifra = createCipheriv("aes-256-gcm", chave(), iv);
  const dados = Buffer.concat([cifra.update(String(texto), "utf8"), cifra.final()]);
  return [VERSAO, iv.toString("base64"), cifra.getAuthTag().toString("base64"), dados.toString("base64")].join(":");
}

/** "v1:iv:tag:dados" -> texto. Devolve "" quando o pacote não abre. */
export function descriptografar(pacote: string): string {
  const partes = String(pacote ?? "").split(":");
  if (partes.length !== 4 || partes[0] !== VERSAO) return "";

  try {
    const decifra = createDecipheriv("aes-256-gcm", chave(), Buffer.from(partes[1], "base64"));
    decifra.setAuthTag(Buffer.from(partes[2], "base64"));
    return Buffer.concat([decifra.update(Buffer.from(partes[3], "base64")), decifra.final()]).toString("utf8");
  } catch {
    // Chave trocada ou dado corrompido: quem chamou trata como "não conectado".
    return "";
  }
}

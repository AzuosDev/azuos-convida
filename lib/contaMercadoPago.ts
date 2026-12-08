// A conta Mercado Pago do anfitrião, guardada no Usuario.
//
// Divisão de trabalho: lib/mercadopago.ts fala com a API (OAuth, checkout,
// webhook) e não conhece o banco; este arquivo guarda, abre e renova os
// tokens. Os tokens ficam criptografados (lib/cripto.ts) e nunca saem daqui:
// o painel recebe só o resumo de `ConexaoMpView`.
import { isValidObjectId } from "mongoose";
import { criptografar, criptoPronto, descriptografar } from "./cripto";
import { conectar } from "./db";
import { ErroHttp } from "./erro";
import { dataCurta } from "./formato";
import { mpConfigurado, renovarTokens, type TokensMp } from "./mercadopago";
import type { ConexaoMpView } from "./tipos";
import Evento from "@/models/Evento";
import Usuario from "@/models/Usuario";

/** Renova o token quando falta menos que isto para vencer. */
const FOLGA_MINUTOS = 10;

/** Dá para usar o Mercado Pago nesta instalação? (credenciais + chave) */
export function mercadoPagoDisponivel() {
  return mpConfigurado() && criptoPronto();
}

const CONEXAO_VAZIA: ConexaoMpView = {
  conectado: false,
  mpUserId: "",
  conectadoEm: "",
  producao: true,
};

async function lerConta(usuarioId: string) {
  if (!isValidObjectId(usuarioId)) return null;
  await conectar();
  return Usuario.findById(usuarioId).select("mercadoPago");
}

/** Resumo da conexão, do jeito que o painel mostra (sem token nenhum). */
export async function conexaoDoUsuario(usuarioId: string): Promise<ConexaoMpView> {
  if (!mercadoPagoDisponivel()) return CONEXAO_VAZIA;

  const conta = await lerConta(usuarioId);
  const mp = conta?.mercadoPago;
  if (!mp?.accessToken) return CONEXAO_VAZIA;

  return {
    conectado: true,
    mpUserId: String(mp.mpUserId ?? ""),
    conectadoEm: mp.conectadoEm ? dataCurta(new Date(mp.conectadoEm)) : "",
    producao: mp.producao !== false,
  };
}

/** Atalho para as regras: o anfitrião já autorizou a Azuos? */
export async function contaMpConectada(usuarioId: string): Promise<boolean> {
  return (await conexaoDoUsuario(usuarioId)).conectado;
}

/** Guarda (ou troca) a conexão do anfitrião depois do OAuth. */
export async function salvarConexao(usuarioId: string, tokens: TokensMp) {
  const conta = await lerConta(usuarioId);
  if (!conta) throw new ErroHttp(404, "Conta não encontrada.");

  conta.set("mercadoPago", {
    mpUserId: tokens.mpUserId,
    accessToken: criptografar(tokens.accessToken),
    refreshToken: criptografar(tokens.refreshToken),
    expiraEm: tokens.expiraEm,
    publicKey: tokens.publicKey,
    escopo: tokens.escopo,
    producao: tokens.producao,
    conectadoEm: new Date(),
  });
  await conta.save();
}

/** Desliga a conta. Os eventos no modo "mercadopago" param de aceitar cartão. */
export async function desconectarConta(usuarioId: string) {
  const conta = await lerConta(usuarioId);
  if (!conta) throw new ErroHttp(404, "Conta não encontrada.");
  conta.set("mercadoPago", {});
  await conta.save();
}

/**
 * access_token do anfitrião, pronto para usar — renovando sozinho quando está
 * perto de vencer. É este token que cria a cobrança, então é ele que define em
 * qual conta o dinheiro cai.
 */
export async function tokenDoAnfitriao(usuarioId: string): Promise<string> {
  if (!mercadoPagoDisponivel())
    throw new ErroHttp(503, "O Mercado Pago não está configurado nesta instalação.");

  const conta = await lerConta(usuarioId);
  const mp = conta?.mercadoPago;
  const token = descriptografar(String(mp?.accessToken ?? ""));

  if (!conta || !token)
    throw new ErroHttp(
      400,
      "O anfitrião deste convite ainda não conectou a conta Mercado Pago."
    );

  const vence = mp?.expiraEm ? new Date(mp.expiraEm).getTime() : 0;
  const precisaRenovar = !vence || vence - Date.now() < FOLGA_MINUTOS * 60 * 1000;
  if (!precisaRenovar) return token;

  const refresh = descriptografar(String(mp?.refreshToken ?? ""));
  // Sem refresh_token não há o que fazer: o token velho ainda pode funcionar,
  // e se não funcionar o anfitrião reconecta no painel.
  if (!refresh) return token;

  try {
    const novos = await renovarTokens(refresh);
    await salvarConexao(usuarioId, novos);
    return novos.accessToken;
  } catch (erro) {
    console.error("Mercado Pago: falha ao renovar o token", erro);
    return token;
  }
}

/** Anfitrião de um evento, para achar o token certo a partir do pagamento. */
export async function anfitriaoDoEvento(eventoId: string): Promise<string> {
  if (!isValidObjectId(eventoId)) return "";
  await conectar();
  const doc = await Evento.findById(eventoId).select("anfitriaoId").lean();
  return String(doc?.anfitriaoId ?? "");
}

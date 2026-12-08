// Conversa com o Mercado Pago: OAuth, Checkout Pro, consulta de pagamento e
// assinatura do webhook.
//
// Este arquivo é só o PROTOCOLO: não toca o banco e não conhece o Usuario. Os
// tokens do anfitrião ficam em lib/contaMercadoPago.ts e a ponte com o modo
// "mercadopago" do cartão fica em lib/cartaoMercadoPago.ts.
//
// Como o dinheiro anda: a cobrança é criada com o token do ANFITRIÃO (OAuth),
// então o valor cai na conta dele. A Azuos só pode ficar com a comissão do
// plano, que vai no `marketplace_fee` — 0 quando o plano não cobra nada.
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { ErroHttp } from "./erro";
import { urlDoSite } from "./site";
import type { StatusPagamento } from "@/models/Pagamento";

const API = "https://api.mercadopago.com";
const AUTORIZACAO = "https://auth.mercadopago.com.br/authorization";

/** Minutos que o checkout fica de pé. Também é o tempo que a cota do presente
 *  fica reservada (ver MINUTOS_CHECKOUT em lib/pagamentos.ts). */
export const MINUTOS_CHECKOUT = 60;

// ---------------------------------------------------------------------------
// Ambiente
// ---------------------------------------------------------------------------

const clientId = () => String(process.env.MP_CLIENT_ID ?? "").trim();
const clientSecret = () => String(process.env.MP_CLIENT_SECRET ?? "").trim();

/** Para onde o Mercado Pago devolve o anfitrião depois de autorizar. */
export function urlDeRetornoOauth() {
  return String(process.env.MP_REDIRECT_URI ?? "").trim() || `${urlDoSite()}/api/mp/callback`;
}

/** Para onde o Mercado Pago avisa que um pagamento mudou. */
export function urlDoWebhook(pagamentoId: string) {
  // O id do nosso Pagamento viaja na URL porque a notificação chega só com o
  // id do pagamento do MP — e para consultá-lo precisamos saber de ANTES qual
  // anfitrião tem o token. Ver app/api/mp/webhook/route.ts.
  return `${urlDoSite()}/api/mp/webhook?p=${encodeURIComponent(pagamentoId)}`;
}

/** As credenciais da aplicação estão no ambiente? */
export function mpConfigurado() {
  return Boolean(clientId() && clientSecret());
}

function exigirCredenciais() {
  if (!mpConfigurado())
    throw new ErroHttp(503, "O Mercado Pago não está configurado nesta instalação.");
}

// ---------------------------------------------------------------------------
// OAuth (autorização do anfitrião)
// ---------------------------------------------------------------------------

const base64url = (dados: Buffer) => dados.toString("base64url");

/** Texto aleatório para o `state` do OAuth e outros usos de uma vez só. */
export function textoAleatorio(bytes = 24) {
  return base64url(randomBytes(bytes));
}

/**
 * Par do PKCE. O verificador fica num cookie httpOnly do anfitrião e só o
 * desafio vai para o Mercado Pago: assim um code roubado no meio do caminho
 * não vira token.
 */
export function parDePkce() {
  const verificador = textoAleatorio(32);
  const desafio = base64url(createHash("sha256").update(verificador).digest());
  return { verificador, desafio };
}

/** Tela de autorização do Mercado Pago, onde o anfitrião diz "sim". */
export function urlDeAutorizacao({ estado, desafio }: { estado: string; desafio: string }) {
  exigirCredenciais();
  const parametros = new URLSearchParams({
    client_id: clientId(),
    response_type: "code",
    platform_id: "mp",
    state: estado,
    redirect_uri: urlDeRetornoOauth(),
    code_challenge: desafio,
    code_challenge_method: "S256",
  });
  return `${AUTORIZACAO}?${parametros.toString()}`;
}

export type TokensMp = {
  accessToken: string;
  refreshToken: string;
  /** Quando o access_token vence */
  expiraEm: Date;
  mpUserId: string;
  publicKey: string;
  escopo: string;
  /** false = credenciais de teste (sandbox) */
  producao: boolean;
};

type RespostaToken = {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
  user_id?: number | string;
  public_key?: string;
  scope?: string;
  live_mode?: boolean;
  message?: string;
  error?: string;
};

async function pedirToken(corpo: Record<string, string>): Promise<TokensMp> {
  exigirCredenciais();

  const resposta = await fetch(`${API}/oauth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ client_id: clientId(), client_secret: clientSecret(), ...corpo }),
    cache: "no-store",
  });

  const dados = (await resposta.json().catch(() => ({}))) as RespostaToken;

  if (!resposta.ok || !dados.access_token) {
    // A mensagem do MP é técnica e em inglês: fica no log, não na tela.
    console.error("Mercado Pago OAuth:", resposta.status, dados.error ?? dados.message ?? "");
    throw new ErroHttp(
      502,
      "O Mercado Pago não aceitou a autorização. Tente conectar de novo em alguns instantes."
    );
  }

  const segundos = Number(dados.expires_in ?? 0) || 60 * 60 * 24 * 180;
  return {
    accessToken: String(dados.access_token),
    refreshToken: String(dados.refresh_token ?? ""),
    // Um minuto de folga: token que vence no caminho não serve para nada.
    expiraEm: new Date(Date.now() + (segundos - 60) * 1000),
    mpUserId: String(dados.user_id ?? ""),
    publicKey: String(dados.public_key ?? ""),
    escopo: String(dados.scope ?? ""),
    producao: dados.live_mode !== false,
  };
}

/** Troca o `code` da autorização pelos tokens do anfitrião. */
export function trocarCodigoPorTokens(code: string, verificador: string) {
  return pedirToken({
    grant_type: "authorization_code",
    code,
    redirect_uri: urlDeRetornoOauth(),
    code_verifier: verificador,
  });
}

/** Renova o access_token antes (ou depois) de vencer. */
export function renovarTokens(refreshToken: string) {
  return pedirToken({ grant_type: "refresh_token", refresh_token: refreshToken });
}

// ---------------------------------------------------------------------------
// Checkout Pro
// ---------------------------------------------------------------------------

export type PreferenciaMp = {
  /** Id da preferência, guardado no Pagamento para rastrear */
  id: string;
  /** Para onde mandar o convidado */
  url: string;
};

export type DadosPreferencia = {
  /** Id do nosso Pagamento: volta no `external_reference` */
  pagamentoId: string;
  titulo: string;
  valor: number;
  convidadoNome: string;
  urlRetorno: string;
  /** Comissão da Azuos em reais. 0 = o anfitrião recebe tudo. */
  taxaPlataforma: number;
  /** Conta de produção? Em teste o checkout é o sandbox. */
  producao: boolean;
};

/**
 * Cria a preferência do Checkout Pro na conta do anfitrião.
 *
 * Só Pix e cartão de crédito: boleto e lotérica demoram dias para cair e
 * deixariam o presente pendurado depois da festa.
 */
export async function criarPreferencia(
  accessToken: string,
  dados: DadosPreferencia
): Promise<PreferenciaMp> {
  const agora = Date.now();

  const corpo: Record<string, unknown> = {
    items: [
      {
        id: dados.pagamentoId,
        title: dados.titulo.slice(0, 120),
        description: `Presente de ${dados.convidadoNome}`.slice(0, 200),
        quantity: 1,
        currency_id: "BRL",
        unit_price: Number(dados.valor.toFixed(2)),
      },
    ],
    payer: { name: dados.convidadoNome.slice(0, 60) },
    external_reference: dados.pagamentoId,
    statement_descriptor: "AZUOSCONVIDA",
    back_urls: {
      success: dados.urlRetorno,
      pending: dados.urlRetorno,
      failure: dados.urlRetorno,
    },
    auto_return: "approved",
    notification_url: urlDoWebhook(dados.pagamentoId),
    payment_methods: {
      excluded_payment_types: [{ id: "ticket" }, { id: "atm" }, { id: "debit_card" }],
      installments: 1,
    },
    expires: true,
    expiration_date_from: new Date(agora).toISOString(),
    expiration_date_to: new Date(agora + MINUTOS_CHECKOUT * 60 * 1000).toISOString(),
    metadata: { pagamento_id: dados.pagamentoId },
  };

  // Comissão da plataforma: só vai quando o plano cobra algo.
  if (dados.taxaPlataforma > 0) corpo.marketplace_fee = Number(dados.taxaPlataforma.toFixed(2));

  const resposta = await fetch(`${API}/checkout/preferences`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      // Mesma chave = mesma preferência: dois cliques não geram duas cobranças.
      "X-Idempotency-Key": dados.pagamentoId,
    },
    body: JSON.stringify(corpo),
    cache: "no-store",
  });

  const retorno = (await resposta.json().catch(() => ({}))) as {
    id?: string;
    init_point?: string;
    sandbox_init_point?: string;
    message?: string;
  };

  if (!resposta.ok || !retorno.id) {
    console.error("Mercado Pago preferência:", resposta.status, retorno.message ?? "");
    throw new ErroHttp(
      502,
      "Não foi possível abrir o pagamento no Mercado Pago. Tente de novo em alguns instantes."
    );
  }

  const url = dados.producao
    ? retorno.init_point || retorno.sandbox_init_point
    : retorno.sandbox_init_point || retorno.init_point;

  if (!url) throw new ErroHttp(502, "O Mercado Pago não devolveu o endereço do pagamento.");

  return { id: String(retorno.id), url };
}

// ---------------------------------------------------------------------------
// Consulta do pagamento
// ---------------------------------------------------------------------------

export type PagamentoMp = {
  id: string;
  /** Status cru do Mercado Pago (approved, pending, rejected...) */
  status: string;
  /** Id do nosso Pagamento, como mandamos na preferência */
  referenciaExterna: string;
  valor: number;
  /** O que sobrou para o anfitrião, já sem a taxa do MP e sem a comissão */
  valorLiquido: number;
  /** pix | credit_card | ... */
  tipoMetodo: string;
};

/** Lê o pagamento na API do Mercado Pago. Fonte da verdade do webhook. */
export async function buscarPagamentoMp(
  accessToken: string,
  id: string
): Promise<PagamentoMp | null> {
  const resposta = await fetch(`${API}/v1/payments/${encodeURIComponent(id)}`, {
    headers: { Authorization: `Bearer ${accessToken}`, Accept: "application/json" },
    cache: "no-store",
  });

  if (resposta.status === 404) return null;

  const dados = (await resposta.json().catch(() => ({}))) as Record<string, any>;
  if (!resposta.ok) {
    console.error("Mercado Pago pagamento:", resposta.status, dados?.message ?? "");
    throw new ErroHttp(502, "Não foi possível consultar o pagamento no Mercado Pago.");
  }

  return {
    id: String(dados.id ?? id),
    status: String(dados.status ?? ""),
    referenciaExterna: String(dados.external_reference ?? ""),
    valor: Number(dados.transaction_amount ?? 0),
    valorLiquido: Number(dados.transaction_details?.net_received_amount ?? 0),
    tipoMetodo: String(dados.payment_type_id ?? ""),
  };
}

/**
 * Procura o pagamento pelo nosso `external_reference`.
 *
 * É a rede de segurança do webhook: se a notificação não chegou (ou chegou sem
 * o `?p=`), é assim que descobrimos que o convidado pagou. Devolve o mais
 * recente, porque o convidado pode ter tentado duas vezes na mesma cobrança.
 */
export async function buscarPagamentoPorReferencia(
  accessToken: string,
  referencia: string
): Promise<PagamentoMp | null> {
  const busca = new URLSearchParams({
    external_reference: referencia,
    sort: "date_created",
    criteria: "desc",
    limit: "5",
  });

  const resposta = await fetch(`${API}/v1/payments/search?${busca.toString()}`, {
    headers: { Authorization: `Bearer ${accessToken}`, Accept: "application/json" },
    cache: "no-store",
  });

  const dados = (await resposta.json().catch(() => ({}))) as { results?: Record<string, any>[] };
  if (!resposta.ok) {
    console.error("Mercado Pago busca:", resposta.status);
    return null;
  }

  const achados = (dados.results ?? []).filter((r) => String(r.external_reference ?? "") === referencia);
  if (!achados.length) return null;

  // Aprovado manda, mesmo que não seja o mais recente: é o que vale.
  const escolhido = achados.find((r) => String(r.status) === "approved") ?? achados[0];

  return {
    id: String(escolhido.id ?? ""),
    status: String(escolhido.status ?? ""),
    referenciaExterna: referencia,
    valor: Number(escolhido.transaction_amount ?? 0),
    valorLiquido: Number(escolhido.transaction_details?.net_received_amount ?? 0),
    tipoMetodo: String(escolhido.payment_type_id ?? ""),
  };
}

/** Status do Mercado Pago traduzido para o do nosso Pagamento. */
export function statusDoPagamentoMp(status: string): StatusPagamento {
  switch (status) {
    case "approved":
      return "confirmado";
    case "pending":
    case "in_process":
    case "in_mediation":
    case "authorized":
      return "pendente";
    default:
      // rejected, cancelled, refunded, charged_back: a cota volta para a lista.
      return "cancelado";
  }
}

/** O método do MP no nosso vocabulário ("pix" ou "cartao"). */
export function metodoDoPagamentoMp(tipoMetodo: string) {
  return tipoMetodo === "pix" || tipoMetodo === "bank_transfer" ? "pix" : "cartao";
}

// ---------------------------------------------------------------------------
// Assinatura do webhook
// ---------------------------------------------------------------------------

const igual = (a: string, b: string) => {
  const x = Buffer.from(a, "utf8");
  const y = Buffer.from(b, "utf8");
  return x.length === y.length && timingSafeEqual(x, y);
};

/**
 * Confere o `x-signature` da notificação (HMAC-SHA256 com MP_WEBHOOK_SECRET
 * sobre `id:<data.id>;request-id:<x-request-id>;ts:<ts>;`).
 *
 * Sem o segredo no ambiente não há o que conferir: a rota segue, porque a
 * verdade do status vem de uma consulta à API do MP com o token do anfitrião —
 * notificação inventada no máximo faz a gente reler um pagamento que existe.
 */
export function assinaturaDoWebhookValida(
  cabecalhos: Headers,
  dataId: string
): { ok: boolean; motivo: string } {
  const segredo = String(process.env.MP_WEBHOOK_SECRET ?? "").trim();
  if (!segredo) return { ok: true, motivo: "sem-segredo" };

  const assinatura = cabecalhos.get("x-signature") ?? "";
  const partes = new Map(
    assinatura.split(",").map((p) => {
      const [chave, ...resto] = p.split("=");
      return [chave.trim(), resto.join("=").trim()] as const;
    })
  );

  const ts = partes.get("ts") ?? "";
  const v1 = partes.get("v1") ?? "";
  if (!ts || !v1) return { ok: false, motivo: "assinatura ausente" };

  const requestId = cabecalhos.get("x-request-id") ?? "";
  const manifesto =
    `${dataId ? `id:${dataId.toLowerCase()};` : ""}` +
    `${requestId ? `request-id:${requestId};` : ""}` +
    `ts:${ts};`;

  const esperado = createHmac("sha256", segredo).update(manifesto).digest("hex");
  return igual(esperado, v1) ? { ok: true, motivo: "" } : { ok: false, motivo: "assinatura inválida" };
}

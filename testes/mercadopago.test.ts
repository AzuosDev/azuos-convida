// Testes do caminho do Mercado Pago: o que, se estiver errado, deixa passar
// um presente que não existe (ou perde um que existe).
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { test } from "node:test";

// A chave precisa existir antes de criptografar: o módulo a lê a cada chamada.
process.env.ENCRYPTION_KEY = "a".repeat(64);

import { criptografar, criptoPronto, descriptografar } from "../lib/cripto";
import {
  assinaturaDoWebhookValida,
  metodoDoPagamentoMp,
  statusDoPagamentoMp,
} from "../lib/mercadopago";
import { valorDaComissao } from "../lib/pagamentos";

// ---------------------------------------------------------------------------
// Tokens guardados no banco
// ---------------------------------------------------------------------------

test("o token vai e volta inteiro, e nunca em texto puro", () => {
  assert.ok(criptoPronto());

  const token = "APP_USR-1234567890-abcdef";
  const pacote = criptografar(token);

  assert.ok(pacote.startsWith("v1:"));
  assert.ok(!pacote.includes(token));
  assert.equal(descriptografar(pacote), token);
});

test("cada cifragem é diferente, mesmo com o mesmo token", () => {
  assert.notEqual(criptografar("igual"), criptografar("igual"));
});

test("pacote mexido não abre (em vez de devolver lixo)", () => {
  const partes = criptografar("APP_USR-segredo").split(":");
  partes[3] = Buffer.from("outro conteudo").toString("base64");
  assert.equal(descriptografar(partes.join(":")), "");
  assert.equal(descriptografar("qualquer coisa"), "");
  assert.equal(descriptografar(""), "");
});

test("chave trocada derruba a leitura, não a aplicação", () => {
  const pacote = criptografar("APP_USR-segredo");
  process.env.ENCRYPTION_KEY = "b".repeat(64);
  assert.equal(descriptografar(pacote), "");
  process.env.ENCRYPTION_KEY = "a".repeat(64);
  assert.equal(descriptografar(pacote), "APP_USR-segredo");
});

// ---------------------------------------------------------------------------
// Assinatura do webhook
// ---------------------------------------------------------------------------

const SEGREDO = "segredo-do-webhook";

function cabecalhos(dataId: string, ts: string, requestId: string, segredo = SEGREDO) {
  const manifesto = `id:${dataId};request-id:${requestId};ts:${ts};`;
  const v1 = createHmac("sha256", segredo).update(manifesto).digest("hex");
  return new Headers({ "x-signature": `ts=${ts},v1=${v1}`, "x-request-id": requestId });
}

test("assinatura certa passa; id, ts ou segredo diferentes não", () => {
  process.env.MP_WEBHOOK_SECRET = SEGREDO;

  assert.ok(assinaturaDoWebhookValida(cabecalhos("123", "1700000000", "req-1"), "123").ok);
  // O id vai no manifesto: notificação de outro pagamento não cola.
  assert.ok(!assinaturaDoWebhookValida(cabecalhos("123", "1700000000", "req-1"), "456").ok);
  assert.ok(
    !assinaturaDoWebhookValida(cabecalhos("123", "1700000000", "req-1", "outro"), "123").ok
  );
  assert.ok(!assinaturaDoWebhookValida(new Headers(), "123").ok);

  delete process.env.MP_WEBHOOK_SECRET;
});

test("sem segredo no ambiente a rota segue, mas avisa", () => {
  delete process.env.MP_WEBHOOK_SECRET;
  const resultado = assinaturaDoWebhookValida(new Headers(), "123");
  assert.ok(resultado.ok);
  assert.equal(resultado.motivo, "sem-segredo");
});

// ---------------------------------------------------------------------------
// Tradução do que o Mercado Pago responde
// ---------------------------------------------------------------------------

test("status do Mercado Pago vira status do presente", () => {
  assert.equal(statusDoPagamentoMp("approved"), "confirmado");
  assert.equal(statusDoPagamentoMp("pending"), "pendente");
  assert.equal(statusDoPagamentoMp("in_process"), "pendente");
  assert.equal(statusDoPagamentoMp("rejected"), "cancelado");
  assert.equal(statusDoPagamentoMp("refunded"), "cancelado");
  // Status novo que a gente não conhece não vira presente confirmado.
  assert.equal(statusDoPagamentoMp("coisa_nova"), "cancelado");
});

test("método do pagamento vira pix ou cartao", () => {
  assert.equal(metodoDoPagamentoMp("pix"), "pix");
  assert.equal(metodoDoPagamentoMp("bank_transfer"), "pix");
  assert.equal(metodoDoPagamentoMp("credit_card"), "cartao");
});

// ---------------------------------------------------------------------------
// Comissão da plataforma (marketplace_fee)
// ---------------------------------------------------------------------------

test("plano sem comissão não retém nada", () => {
  assert.equal(valorDaComissao(250, 0), 0);
  assert.equal(valorDaComissao(250, -3), 0);
  assert.equal(valorDaComissao(0, 5), 0);
});

test("comissão é arredondada ao centavo", () => {
  assert.equal(valorDaComissao(100, 5), 5);
  assert.equal(valorDaComissao(149.9, 7), 10.49);
  assert.equal(valorDaComissao(33.33, 3), 1);
});

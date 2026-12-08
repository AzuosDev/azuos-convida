// Testes da configuração de recebimento do evento.
// É o caminho do dinheiro: o que passa daqui define para quem o convidado paga.
import assert from "node:assert/strict";
import { test } from "node:test";
import { cartaoAtivo, valorNoCartao } from "../lib/cartao";
import {
  configRecebimento,
  normalizarRecebimento,
  pixAtivo,
  recebimentoPendente,
} from "../lib/recebimento";

const pixValido = {
  chave: "(88) 99640-6673",
  tipoChave: "telefone" as const,
  nomeRecebedor: "Talita Souza",
  cidade: "Juazeiro do Norte",
};

test("Pix válido é normalizado e fica ativo", () => {
  const config = normalizarRecebimento({ pix: pixValido });
  assert.equal(config.pix.chave, "+5588996406673");
  assert.ok(pixAtivo(config));
  assert.equal(recebimentoPendente(config), "");
});

test("chave em branco é aceita (o anfitrião pode estar só salvando o cartão)", () => {
  const config = normalizarRecebimento({ pix: { ...pixValido, chave: "" } });
  assert.equal(config.pix.chave, "");
  assert.ok(!pixAtivo(config));
});

test("chave sem nome ou sem cidade é recusada", () => {
  assert.throws(() => normalizarRecebimento({ pix: { ...pixValido, nomeRecebedor: "" } }));
  assert.throws(() => normalizarRecebimento({ pix: { ...pixValido, cidade: "" } }));
});

test("chave inválida não entra no evento", () => {
  assert.throws(() =>
    normalizarRecebimento({ pix: { ...pixValido, tipoChave: "cpf", chave: "123.456.789-00" } })
  );
});

test("link de cartão precisa ser https e some quando o modo é outro", () => {
  assert.throws(() => normalizarRecebimento({ cartao: { modo: "link", link: "" } }));
  assert.throws(() =>
    normalizarRecebimento({ cartao: { modo: "link", link: "http://mpago.la/abc" } })
  );

  const comLink = normalizarRecebimento({ cartao: { modo: "link", link: "https://mpago.la/abc" } });
  assert.ok(cartaoAtivo(comLink.cartao));

  const semCartao = normalizarRecebimento({
    cartao: { modo: "nenhum", link: "https://mpago.la/abc" },
  });
  assert.equal(semCartao.cartao.link, "");
  assert.ok(!cartaoAtivo(semCartao.cartao));
});

test("Mercado Pago só recebe com a conta do anfitrião conectada", () => {
  const config = normalizarRecebimento({ cartao: { modo: "mercadopago" } });
  assert.equal(config.cartao.modo, "mercadopago");
  // O modo escolhido não basta: sem conta conectada não há para onde cobrar.
  assert.ok(!cartaoAtivo(config.cartao));
  assert.equal(
    recebimentoPendente(config),
    "conectar sua conta Mercado Pago (ou cadastrar uma chave Pix)"
  );

  // `contaConectada` é preenchido por quem tem banco à mão (lib/pagamentos.ts).
  assert.ok(cartaoAtivo({ ...config.cartao, contaConectada: true }));
  assert.equal(recebimentoPendente(config, true), "");
});

test("no Mercado Pago não há repasse de taxa (a mesma tela aceita Pix)", () => {
  const { cartao } = normalizarRecebimento({
    cartao: { modo: "mercadopago", repassarTaxa: true, taxaPercentual: 5 },
  });
  assert.ok(!cartao.repassarTaxa);
  assert.equal(cartao.taxaPercentual, 0);
  assert.equal(valorNoCartao(100, cartao), 100);
});

test("repassar taxa sem informar a taxa é recusado", () => {
  assert.throws(() =>
    normalizarRecebimento({ cartao: { modo: "link", link: "https://x.com/a", repassarTaxa: true } })
  );
});

test("a taxa do cartão só entra no cartão", () => {
  const { cartao } = normalizarRecebimento({
    cartao: { modo: "link", link: "https://x.com/a", repassarTaxa: true, taxaPercentual: 5 },
  });
  assert.equal(valorNoCartao(100, cartao), 105);
  assert.equal(valorNoCartao(250, { ...cartao, repassarTaxa: false }), 250);
});

test("sem Pix e sem cartão, o evento não pode publicar", () => {
  assert.equal(
    recebimentoPendente(configRecebimento({})),
    "uma forma de receber os presentes (Pix ou cartão)"
  );
});

test("documento sem os campos novos não quebra a leitura", () => {
  const config = configRecebimento({ slug: "festa-antiga" });
  assert.equal(config.pix.tipoChave, "aleatoria");
  assert.equal(config.cartao.modo, "nenhum");
  assert.ok(!pixAtivo(config));
});

// Testes da confirmação de presença.
// O que importa aqui: o prazo fecha os dois caminhos, quem não vai não leva
// ninguém, e evento antigo (sem os campos novos) continua recebendo RSVP.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  configRsvp,
  montarRsvpView,
  normalizarConfirmacao,
  prazoDoFormulario,
  rsvpEncerrado,
  totaisConfirmacoes,
  confirmacaoPainel,
} from "../lib/rsvp";

test("documento sem os campos novos aceita formulário e WhatsApp", () => {
  const { modo, prazo } = configRsvp({});
  assert.equal(modo, "ambos");
  assert.equal(prazo, null);

  const view = montarRsvpView({}, true);
  assert.ok(view.formulario);
  assert.ok(view.whatsapp);
  assert.equal(view.encerrado, false);
  assert.equal(view.prazo, "");
});

test("modo escolhido manda em qual botão aparece", () => {
  assert.equal(montarRsvpView({ modoRsvp: "formulario" }, true).whatsapp, false);
  assert.equal(montarRsvpView({ modoRsvp: "whatsapp" }, true).formulario, false);
  // Sem WhatsApp cadastrado o botão não aparece, mesmo no modo "ambos".
  assert.equal(montarRsvpView({ modoRsvp: "ambos" }, false).whatsapp, false);
});

test("prazo vencido fecha o formulário e o WhatsApp", () => {
  const ontem = new Date(Date.now() - 86400000);
  const view = montarRsvpView({ modoRsvp: "ambos", rsvpPrazo: ontem }, true);
  assert.ok(view.encerrado);
  assert.equal(view.formulario, false);
  assert.equal(view.whatsapp, false);
  assert.ok(view.prazo);
});

test("a data limite vale até o fim do dia escolhido", () => {
  const prazo = prazoDoFormulario("2026-10-22");
  assert.ok(prazo);
  // 23:59 de Brasília é 02:59 do dia seguinte em UTC.
  assert.equal(prazo?.toISOString(), "2026-10-23T02:59:00.000Z");
  assert.equal(prazoDoFormulario(""), null);
  assert.ok(!rsvpEncerrado(prazo, new Date("2026-10-22T20:00:00Z")));
  assert.ok(rsvpEncerrado(prazo, new Date("2026-10-23T12:00:00Z")));
});

test("quem não vai não leva acompanhante", () => {
  const dados = normalizarConfirmacao({
    nome: "Maria Souza",
    telefone: "(88) 99640-6673",
    vai: false,
    acompanhantes: { quantidade: 3, nomes: ["João", "Ana"] },
  });
  assert.equal(dados.telefone, "5588996406673");
  assert.equal(dados.acompanhantes.quantidade, 0);
  assert.deepEqual(dados.acompanhantes.nomes, []);
});

test("nome e WhatsApp são obrigatórios", () => {
  assert.throws(() => normalizarConfirmacao({ nome: "M", telefone: "88996406673" }));
  assert.throws(() => normalizarConfirmacao({ nome: "Maria Souza", telefone: "" }));
});

test("os totais somam pessoas, não respostas", () => {
  const lista = [
    { nome: "Maria", vai: true, acompanhantes: { quantidade: 2 }, _id: "1" },
    { nome: "José", vai: true, acompanhantes: { quantidade: 0 }, _id: "2" },
    { nome: "Ana", vai: false, acompanhantes: { quantidade: 0 }, _id: "3" },
  ].map(confirmacaoPainel);

  const totais = totaisConfirmacoes(lista);
  assert.equal(totais.vaoQtd, 2);
  assert.equal(totais.pessoas, 4);
  assert.equal(totais.naoVaoQtd, 1);
});

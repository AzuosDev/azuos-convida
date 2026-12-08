// Testes dos planos: preço e limites.
// O que está aqui é a regra da fase 6: preço só existe quando a Azuos digita
// no admin, e o limite de temas nunca tira da festa o tema que ela já usa.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  PLANOS_PADRAO,
  precoDefinido,
  temasPermitidos,
  textoLimite,
  textoPreco,
  type LimitesPlano,
} from "../lib/planos";

const TEMAS = ["classico-rosa", "creme-sereno", "salvia", "noite", "confete", "minimal"];

const limites = (parcial: Partial<LimitesPlano> = {}): LimitesPlano => ({
  eventosAtivos: 1,
  presentes: 15,
  temas: 1,
  cotas: false,
  ...parcial,
});

test("a semente dos planos não traz preço inventado", () => {
  const gratis = PLANOS_PADRAO.find((p) => p.chave === "gratis");
  assert.equal(gratis?.preco, 0, "o plano grátis é grátis de verdade");

  for (const plano of PLANOS_PADRAO.filter((p) => p.chave !== "gratis")) {
    assert.equal(plano.preco, null, `${plano.chave} não pode nascer com preço de exemplo`);
    assert.equal(precoDefinido(plano), false);
  }
});

test("preço sem valor no banco vira frase, não número", () => {
  assert.equal(textoPreco(null), "Preço a definir");
  // O Intl separa o símbolo do número com espaço fixo, por isso a comparação
  // é por expressão regular e não por igualdade de texto.
  assert.match(textoPreco(0), /^R\$\s0,00$/);
  assert.match(textoPreco(59), /^R\$\s59,00$/);
});

test("o limite de temas corta a lista, mas mantém o tema em uso", () => {
  assert.deepEqual(temasPermitidos(TEMAS, limites({ temas: 2 })), [
    "classico-rosa",
    "creme-sereno",
  ]);

  // Tema que a plataforma deu como padrão do tipo de festa continua escolhível.
  assert.deepEqual(temasPermitidos(TEMAS, limites({ temas: 1 }), "confete"), [
    "classico-rosa",
    "confete",
  ]);

  // Sem limite, a lista inteira — e nada é duplicado.
  assert.deepEqual(temasPermitidos(TEMAS, limites({ temas: null }), "noite"), TEMAS);
  assert.deepEqual(temasPermitidos(TEMAS, limites({ temas: 1 }), "classico-rosa"), [
    "classico-rosa",
  ]);
});

test("texto do limite fala no singular, no plural e no ilimitado", () => {
  assert.equal(textoLimite(null, "presente", "presentes"), "presentes ilimitados");
  assert.equal(textoLimite(1, "presente", "presentes"), "1 presente");
  assert.equal(textoLimite(15, "presente", "presentes"), "Até 15 presentes");
});

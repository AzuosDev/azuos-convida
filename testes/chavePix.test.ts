// Testes da validação da chave Pix do anfitrião.
// Chave errada não dá erro em lugar nenhum: o convidado paga para outra
// pessoa. Por isso CPF e CNPJ vão com dígito verificador.
import assert from "node:assert/strict";
import { test } from "node:test";
import { cnpjValido, cpfValido, normalizarChavePix } from "../lib/chavePix";

test("CPF: confere os dois dígitos verificadores", () => {
  assert.ok(cpfValido("123.456.789-09"));
  assert.ok(cpfValido("52998224725"));
  assert.ok(!cpfValido("123.456.789-00"));
  assert.ok(!cpfValido("11111111111"));
  assert.ok(!cpfValido("1234567890"));
});

test("CNPJ: confere os dois dígitos verificadores", () => {
  assert.ok(cnpjValido("12.345.678/0001-95"));
  assert.ok(!cnpjValido("12.345.678/0001-00"));
  assert.ok(!cnpjValido("00000000000000"));
  assert.ok(!cnpjValido("1234567800019"));
});

test("CPF e CNPJ são guardados só com dígitos", () => {
  assert.equal(normalizarChavePix("cpf", "123.456.789-09"), "12345678909");
  assert.equal(normalizarChavePix("cnpj", "12.345.678/0001-95"), "12345678000195");
});

test("telefone ganha o +55 e aceita só número brasileiro", () => {
  assert.equal(normalizarChavePix("telefone", "(88) 99640-6673"), "+5588996406673");
  assert.equal(normalizarChavePix("telefone", "8832112233"), "+558832112233");
  assert.equal(normalizarChavePix("telefone", "+55 88 99640-6673"), "+5588996406673");
  assert.throws(() => normalizarChavePix("telefone", "99640-6673"));
  assert.throws(() => normalizarChavePix("telefone", "1 202 555 0143"));
});

test("e-mail vira minúsculo e precisa de domínio", () => {
  assert.equal(normalizarChavePix("email", " Maria@Exemplo.COM "), "maria@exemplo.com");
  assert.throws(() => normalizarChavePix("email", "maria@exemplo"));
  assert.throws(() => normalizarChavePix("email", "maria.exemplo.com"));
  assert.throws(() => normalizarChavePix("email", `${"a".repeat(80)}@exemplo.com`));
});

test("chave aleatória precisa ser UUID", () => {
  assert.equal(
    normalizarChavePix("aleatoria", "123E4567-E12B-12D1-A456-426655440000"),
    "123e4567-e12b-12d1-a456-426655440000"
  );
  assert.throws(() => normalizarChavePix("aleatoria", "123e4567e12b12d1a456426655440000"));
  assert.throws(() => normalizarChavePix("aleatoria", "nao-e-uuid"));
});

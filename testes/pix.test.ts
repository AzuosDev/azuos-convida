// Testes do gerador de Pix copia e cola (BR Code EMV).
//
// Rodar: npm test
//
// Os payloads esperados foram gerados por uma implementação independente do
// Manual do BR Code (BCB) e conferidos campo por campo. O CRC é verificado
// contra o vetor padrão do CRC-16/CCITT-FALSE ("123456789" -> 0x29B1), que é
// o algoritmo exigido pelo manual (polinômio 0x1021, inicial 0xFFFF).
import assert from "node:assert/strict";
import { test } from "node:test";
import { crc16, gerarPixCopiaECola } from "../lib/pix";

test("crc16 bate com o vetor padrão do CRC-16/CCITT-FALSE", () => {
  assert.equal(crc16("123456789"), "29B1");
  assert.equal(crc16(""), "FFFF");
});

test("Pix com valor fixo (chave de e-mail)", () => {
  assert.equal(
    gerarPixCopiaECola({
      chave: "maria@exemplo.com",
      nomeRecebedor: "Maria Silva",
      cidade: "Fortaleza",
      valor: 150,
      txid: "PX7A3F91C2D4",
    }),
    "00020101021226390014br.gov.bcb.pix0117maria@exemplo.com5204000053039865406150.005802BR5911MARIA SILVA6009FORTALEZA62160512PX7A3F91C2D46304D994"
  );
});

test("Pix sem valor: o convidado digita quanto quer dar", () => {
  const semValor = gerarPixCopiaECola({
    chave: "maria@exemplo.com",
    nomeRecebedor: "Maria Silva",
    cidade: "Fortaleza",
    txid: "PX7A3F91C2D4",
  });
  // Sem o campo 54 (valor) no payload.
  assert.ok(!semValor.includes("5406"));
  assert.equal(
    semValor,
    "00020101021226390014br.gov.bcb.pix0117maria@exemplo.com5204000053039865802BR5911MARIA SILVA6009FORTALEZA62160512PX7A3F91C2D46304C37B"
  );
});

test("Pix com chave de CPF", () => {
  assert.equal(
    gerarPixCopiaECola({
      chave: "12345678909",
      nomeRecebedor: "Jose da Silva",
      cidade: "Sao Paulo",
      valor: 99.9,
      txid: "PXABC123",
    }),
    "00020101021226330014br.gov.bcb.pix011112345678909520400005303986540599.905802BR5913JOSE DA SILVA6009SAO PAULO62120508PXABC12363048D61"
  );
});

test("Pix com chave de CNPJ (txid com hífen é limpo)", () => {
  assert.equal(
    gerarPixCopiaECola({
      chave: "12345678000195",
      nomeRecebedor: "Azuos Dev LTDA",
      cidade: "Fortaleza",
      valor: 59,
      txid: "AZ-4F7K",
    }),
    "00020101021226360014br.gov.bcb.pix011412345678000195520400005303986540559.005802BR5914AZUOS DEV LTDA6009FORTALEZA62100506AZ4F7K63048395"
  );
});

test("Pix com chave de telefone (cidade longa é cortada em 15)", () => {
  assert.equal(
    gerarPixCopiaECola({
      chave: "+5588996406673",
      nomeRecebedor: "Talita e Kel",
      cidade: "Juazeiro do Norte",
      valor: 1000,
      txid: "PX0001",
    }),
    "00020101021226360014br.gov.bcb.pix0114+558899640667352040000530398654071000.005802BR5912TALITA E KEL6015JUAZEIRO DO NOR62100506PX00016304E75F"
  );
});

test("Pix com chave aleatória (txid sem letra nem número cai no padrão)", () => {
  assert.equal(
    gerarPixCopiaECola({
      chave: "123e4567-e12b-12d1-a456-426655440000",
      nomeRecebedor: "Fulano de Tal",
      cidade: "BRASILIA",
      valor: 15,
      txid: "***",
    }),
    "00020101021226580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-426655440000520400005303986540515.005802BR5913FULANO DE TAL6008BRASILIA62090505AZUOS6304FE99"
  );
});

test("acentos saem, nome corta em 25 e cidade em 15", () => {
  assert.equal(
    gerarPixCopiaECola({
      chave: "maria@exemplo.com",
      nomeRecebedor: "Joaquim José da Silva Xavier Tiradentes",
      cidade: "São João do Jaguaribe",
      valor: 10.5,
      txid: "PX!@#9zZ",
    }),
    "00020101021226390014br.gov.bcb.pix0117maria@exemplo.com520400005303986540510.505802BR5925JOAQUIM JOSE DA SILVA XAV6015SAO JOAO DO JAG62090505PX9ZZ63043EF0"
  );
});

test("valor com centavos sai com duas casas", () => {
  assert.equal(
    gerarPixCopiaECola({
      chave: "maria@exemplo.com",
      nomeRecebedor: "Maria Silva",
      cidade: "Fortaleza",
      valor: 1234.56,
      txid: "PX1",
    }),
    "00020101021226390014br.gov.bcb.pix0117maria@exemplo.com52040000530398654071234.565802BR5911MARIA SILVA6009FORTALEZA62070503PX16304491F"
  );
});

test("sem chave Pix não há payload", () => {
  assert.equal(
    gerarPixCopiaECola({ chave: "  ", nomeRecebedor: "Maria", cidade: "Fortaleza", valor: 10 }),
    ""
  );
});

test("o payload sempre termina com o CRC do próprio payload", () => {
  const payload = gerarPixCopiaECola({
    chave: "maria@exemplo.com",
    nomeRecebedor: "Maria Silva",
    cidade: "Fortaleza",
    valor: 77.7,
    txid: "PXTESTE",
  });
  assert.equal(payload.slice(-8, -4), "6304");
  assert.equal(payload.slice(-4), crc16(payload.slice(0, -4)));
});

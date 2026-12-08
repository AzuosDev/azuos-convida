// Pix copia e cola (BR Code EMV) da Azuos, para o anfitrião pagar a publicação.
//
// O BR Code é uma sequência de campos "ID + tamanho + valor" (padrão EMV®QRCPS
// do Banco Central), fechada por um CRC16-CCITT. Montamos aqui porque o valor
// e o txid mudam a cada pedido — e porque não vale a pena uma dependência
// inteira para 60 linhas de string.
//
// Referência: Manual do BR Code (BCB), versão 2.0.

/** Remove acentos e tudo que o BR Code não aceita em nome e cidade. */
function limpar(texto: string, maximo: number) {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9 ]/g, "")
    .trim()
    .slice(0, maximo)
    .toUpperCase();
}

/** Só letras e números: o txid do Pix não aceita hífen nem espaço. */
function limparTxid(texto: string) {
  const limpo = texto.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 25);
  return limpo || "AZUOS";
}

/** Campo EMV: id + tamanho em 2 dígitos + valor. */
function campo(id: string, valor: string) {
  return `${id}${String(valor.length).padStart(2, "0")}${valor}`;
}

/** CRC16-CCITT (polinômio 0x1021, inicial 0xFFFF), em 4 dígitos hexadecimais. */
export function crc16(texto: string) {
  let crc = 0xffff;
  for (let i = 0; i < texto.length; i++) {
    crc ^= texto.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

export type DadosPix = {
  /** Chave Pix do recebedor (e-mail, telefone, CPF/CNPJ ou aleatória) */
  chave: string;
  nomeRecebedor: string;
  cidade: string;
  /** Valor em reais. 0 ou vazio = o pagador digita o valor */
  valor?: number;
  /** Identificador do pedido (vira o txid; só letras e números) */
  txid?: string;
};

/**
 * Monta o BR Code para copiar e colar (e para desenhar o QR code).
 * Devolve "" quando a chave Pix ainda não foi configurada no admin.
 */
export function gerarPixCopiaECola({ chave, nomeRecebedor, cidade, valor, txid }: DadosPix) {
  const chaveLimpa = String(chave ?? "").trim();
  if (!chaveLimpa) return "";

  const conta = campo("00", "br.gov.bcb.pix") + campo("01", chaveLimpa);

  const partes = [
    campo("00", "01"),
    // 12 = QR de pagamento único: cada pedido tem o seu valor e o seu txid.
    campo("01", "12"),
    campo("26", conta),
    campo("52", "0000"),
    campo("53", "986"),
  ];

  if (valor && valor > 0) partes.push(campo("54", valor.toFixed(2)));

  partes.push(
    campo("58", "BR"),
    campo("59", limpar(nomeRecebedor || "AZUOS", 25) || "AZUOS"),
    campo("60", limpar(cidade || "BRASIL", 15) || "BRASIL"),
    campo("62", campo("05", limparTxid(txid ?? "")))
  );

  const semCrc = `${partes.join("")}6304`;
  return `${semCrc}${crc16(semCrc)}`;
}

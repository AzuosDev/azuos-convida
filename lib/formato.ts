// Formatação de valores e datas em pt-BR.

/** Fuso usado para exibir as datas dos eventos. */
export const FUSO = "America/Sao_Paulo";

export const brl = (valor: number) =>
  valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** Aplica o acréscimo (%) que o anfitrião repassa ao convidado. */
export function valorComAcrescimo(valor: number, acrescimoPercentual: number) {
  return Math.round(valor * (1 + (acrescimoPercentual || 0) / 100) * 100) / 100;
}

function partes(data: Date) {
  const fmt = new Intl.DateTimeFormat("pt-BR", {
    timeZone: FUSO,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const mapa: Record<string, string> = {};
  for (const p of fmt.formatToParts(data)) mapa[p.type] = p.value;
  return mapa;
}

/** "22 | 10 | 2026" */
export function dataExibicao(data: Date) {
  const p = partes(data);
  return `${p.day} | ${p.month} | ${p.year}`;
}

/** "Quinta-feira" */
export function diaDaSemana(data: Date) {
  const texto = new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, weekday: "long" }).format(data);
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** "19" quando for hora cheia, senão "19h30" */
export function horaExibicao(data: Date) {
  const p = partes(data);
  return p.minute === "00" ? String(Number(p.hour)) : `${Number(p.hour)}h${p.minute}`;
}

/** "22/10/2026" — usado em metadata e descrições */
export function dataCurta(data: Date) {
  const p = partes(data);
  return `${p.day}/${p.month}/${p.year}`;
}

/**
 * Converte o valor de um <input type="datetime-local"> em Date.
 * O horário digitado é sempre o de Brasília (-03:00) — o Brasil não tem
 * horário de verão desde 2019, então o deslocamento é fixo.
 */
export function dataDoFormulario(valor: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(String(valor).trim());
  if (!m) return null;
  const data = new Date(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:00-03:00`);
  return Number.isNaN(data.getTime()) ? null : data;
}

/** Date -> "2026-10-22T19:00" para preencher o <input type="datetime-local">. */
export function dataParaFormulario(data: Date | string | null | undefined) {
  if (!data) return "";
  const d = new Date(data);
  if (Number.isNaN(d.getTime())) return "";
  const p = partes(d);
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

/** Transforma nomes em slug: "Talita e Kel" -> "talita-e-kel" */
export function gerarSlug(texto: string) {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

/** Lista de nomes em texto: ["A","B"] -> "A e B"; ["A","B","C"] -> "A, B e C" */
export function listarNomes(nomes: string[]) {
  const limpos = nomes.filter(Boolean);
  if (limpos.length <= 1) return limpos[0] ?? "";
  return `${limpos.slice(0, -1).join(", ")} e ${limpos[limpos.length - 1]}`;
}

/** "9 de maio de 2026" — usado nos cartões e cabeçalhos do painel. */
export function dataLonga(data: Date) {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: FUSO,
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(data);
}

/** Dias inteiros até a data (0 = hoje, negativo = já passou). */
export function diasAte(data: Date, agora = new Date()) {
  const dia = (d: Date) => {
    const p = partes(d);
    return Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day));
  };
  return Math.round((dia(data) - dia(agora)) / 86400000);
}

/** Contagem pronta para a tela: "em 152 dias", "hoje", "já passou". */
export function contagemDias(data: Date, agora = new Date()) {
  const dias = diasAte(data, agora);
  if (dias === 0) return "é hoje";
  if (dias === 1) return "amanhã";
  if (dias > 1) return `em ${dias} dias`;
  return "já passou";
}

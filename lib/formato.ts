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

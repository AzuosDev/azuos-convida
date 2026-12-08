// Regras do endereço do convite: azuosconvida.com.br/{slug}
import Evento from "@/models/Evento";
import { conectar } from "./db";
import { gerarSlug } from "./formato";

/** Caminhos do site que não podem virar slug de evento. */
export const SLUGS_RESERVADOS = new Set([
  "api",
  "painel",
  "entrar",
  "cadastrar",
  "sair",
  "login",
  "logout",
  "conta",
  "admin",
  "app",
  "termos",
  "privacidade",
  "precos",
  "planos",
  "sobre",
  "contato",
  "ajuda",
  "blog",
  "exemplos",
  "convite",
  "previa",
  "eventos",
  "presentes",
  "obrigado",
  "static",
  "public",
  "favicon",
  "robots",
  "sitemap",
  "_next",
  "nao-encontrado",
]);

export const MINIMO_SLUG = 3;
export const MAXIMO_SLUG = 60;

/** Devolve a mensagem de erro, ou null quando o slug é válido. */
export function validarSlug(slug: string) {
  const valor = String(slug ?? "").trim().toLowerCase();
  if (valor.length < MINIMO_SLUG) return `O endereço precisa ter ao menos ${MINIMO_SLUG} letras.`;
  if (valor.length > MAXIMO_SLUG) return `O endereço pode ter no máximo ${MAXIMO_SLUG} letras.`;
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(valor))
    return "Use só letras minúsculas, números e hífen (ex: talita-e-kel).";
  if (SLUGS_RESERVADOS.has(valor)) return "Este endereço é reservado. Escolha outro.";
  return null;
}

/** O slug está livre? `exceto` é o id do próprio evento, ao editar. */
export async function slugDisponivel(slug: string, exceto?: string) {
  await conectar();
  const filtro: Record<string, unknown> = { slug: String(slug).trim().toLowerCase() };
  if (exceto) filtro._id = { $ne: exceto };
  return !(await Evento.exists(filtro));
}

/** Gera um slug livre a partir de um texto, acrescentando -2, -3... se preciso. */
export async function slugUnico(texto: string, exceto?: string) {
  const base = gerarSlug(texto) || "convite";
  if (validarSlug(base) === null && (await slugDisponivel(base, exceto))) return base;

  for (let i = 2; i <= 50; i++) {
    const tentativa = `${base.slice(0, MAXIMO_SLUG - 4)}-${i}`;
    if (validarSlug(tentativa) === null && (await slugDisponivel(tentativa, exceto)))
      return tentativa;
  }
  return `${base.slice(0, MAXIMO_SLUG - 7)}-${Date.now().toString(36).slice(-5)}`;
}

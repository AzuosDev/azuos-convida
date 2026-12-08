// Normalização e validação dos dados do evento.
// Tudo que chega do navegador passa por aqui: o cliente nunca define `publicado`,
// `anfitriaoId` nem campos que o tipo de evento escolhido não usa.
import { ErroHttp } from "./erro";
import { dataDoFormulario } from "./formato";
import { recebimentoPendente } from "./recebimento";
import { ehModoRsvp, prazoDoFormulario } from "./rsvp";
import { temCampo, TIPOS, type TipoEvento } from "./tiposEvento";

const texto = (valor: unknown, maximo: number) => String(valor ?? "").trim().slice(0, maximo);

function objeto(valor: unknown): Record<string, unknown> {
  return valor && typeof valor === "object" ? (valor as Record<string, unknown>) : {};
}

function link(valor: unknown) {
  const url = texto(valor, 500);
  if (!url) return "";
  if (!/^https?:\/\//i.test(url))
    throw new ErroHttp(400, "Os links de mapa devem começar com http:// ou https://");
  return url;
}

/** Aceita só URL https (Vercel Blob) ou caminho local em /public. */
export function validarImagem(valor: unknown) {
  const url = texto(valor, 600);
  if (!url) return "";
  if (!/^https:\/\//i.test(url) && !url.startsWith("/"))
    throw new ErroHttp(400, "Endereço de foto inválido.");
  return url;
}

/** Aceita array ou texto com um nome por linha. */
function listaDeNomes(valor: unknown, maximo: number) {
  const bruto = Array.isArray(valor) ? valor : String(valor ?? "").split(/[\n;]/);
  return bruto
    .map((nome) => texto(nome, 60))
    .filter(Boolean)
    .slice(0, maximo);
}

function grupoFamilia(valor: unknown) {
  const g = objeto(valor);
  return { titulo: texto(g.titulo, 40), nomes: listaDeNomes(g.nomes, 6) };
}

const GRUPO_VAZIO = { titulo: "", nomes: [] as string[] };
const LOCAL_VAZIO = { nome: "", mapa: "" };

/** Monta o objeto que vai para o banco, já limpo e dentro dos limites. */
export function normalizarEvento(corpo: Record<string, unknown>, tipo: TipoEvento) {
  const definicao = TIPOS[tipo];

  const anfitrioes = listaDeNomes(corpo.anfitrioes, definicao.maxAnfitrioes);
  if (!anfitrioes.length)
    throw new ErroHttp(400, `Informe ${definicao.rotuloAnfitrioes.toLowerCase()}.`);

  const dataBruta = texto(corpo.data, 40);
  const data = dataBruta ? dataDoFormulario(dataBruta) : null;
  if (dataBruta && !data) throw new ErroHttp(400, "Data e hora inválidas.");

  const whatsapp = texto(corpo.whatsappRsvp, 30).replace(/\D/g, "");
  if (whatsapp && (whatsapp.length < 10 || whatsapp.length > 15))
    throw new ErroHttp(400, "WhatsApp inválido. Use DDI + DDD + número (ex: 5588996406673).");

  const idadeBruta = Number(corpo.idade);
  const idade = Number.isFinite(idadeBruta) && idadeBruta > 0 ? Math.round(idadeBruta) : null;
  if (idade !== null && idade > 130) throw new ErroHttp(400, "Idade inválida.");

  const fotos = objeto(corpo.fotos);
  const local1 = objeto(corpo.localPrincipal);
  const local2 = objeto(corpo.localSecundario);
  const familia = objeto(corpo.familia);
  const livre = objeto(corpo.valorLivre);

  const usa = (campo: Parameters<typeof temCampo>[1]) => temCampo(tipo, campo);

  return {
    tipo,
    titulo: texto(corpo.titulo, 120),
    anfitrioes,
    iniciais: usa("iniciais") ? texto(corpo.iniciais, 4).toUpperCase() : "",
    data,

    idade: usa("idade") ? idade : null,
    homenageado: usa("homenageado") ? texto(corpo.homenageado, 60) : "",
    instituicao: usa("instituicao") ? texto(corpo.instituicao, 140) : "",

    localPrincipal: { nome: texto(local1.nome, 140), mapa: link(local1.mapa) },
    localSecundario: usa("localSecundario")
      ? { nome: texto(local2.nome, 140), mapa: link(local2.mapa) }
      : { ...LOCAL_VAZIO },

    modoRsvp: ehModoRsvp(corpo.modoRsvp) ? corpo.modoRsvp : "ambos",
    rsvpPrazo: prazoDoFormulario(corpo.rsvpPrazo),
    whatsappRsvp: whatsapp,
    mensagemRsvp: texto(corpo.mensagemRsvp, 240),

    versiculo: usa("versiculo") ? texto(corpo.versiculo, 400) : "",
    versiculoRef: usa("versiculo") ? texto(corpo.versiculoRef, 60) : "",
    bencao: usa("bencao") ? texto(corpo.bencao, 200) : "",
    familia: usa("familia")
      ? { grupo1: grupoFamilia(familia.grupo1), grupo2: grupoFamilia(familia.grupo2) }
      : { grupo1: { ...GRUPO_VAZIO }, grupo2: { ...GRUPO_VAZIO } },

    fotos: {
      topo: validarImagem(fotos.topo),
      meio: validarImagem(fotos.meio),
      final: validarImagem(fotos.final),
    },

    acrescimoPercentual: Math.min(30, Math.max(0, Math.round(Number(corpo.acrescimoPercentual) || 0))),
    valorLivre: {
      ativo: Boolean(livre.ativo),
      minimo: Math.min(5000, Math.max(1, Math.round(Number(livre.minimo) || 30))),
    },
  };
}

/** O que ainda falta para o evento poder ser publicado.
 *  `contaMpConectada` vem de `contaMpDoEvento()` (lib/evento.ts): no modo
 *  "mercadopago" o convite só recebe se a conta do anfitrião estiver ligada. */
export function pendenciasParaPublicar(
  evento: {
    anfitrioes?: unknown;
    data?: unknown;
    slug?: unknown;
    pix?: unknown;
    cartao?: unknown;
  },
  contaMpConectada = false
) {
  const faltando: string[] = [];
  if (!Array.isArray(evento.anfitrioes) || !evento.anfitrioes.length)
    faltando.push("os nomes de quem convida");
  if (!evento.data) faltando.push("a data do evento");
  if (!evento.slug) faltando.push("o endereço do convite");
  // Sem Pix nem cartão o convite entraria no ar sem jeito de receber presente.
  const recebimento = recebimentoPendente(evento as Record<string, any>, contaMpConectada);
  if (recebimento) faltando.push(recebimento);
  return faltando;
}

/** Valida o preço e o nome de um presente. */
export function normalizarPresente(corpo: Record<string, unknown>) {
  const nome = texto(corpo.nome, 80);
  if (nome.length < 2) throw new ErroHttp(400, "Informe o nome do presente.");

  const valor = Math.round(Number(String(corpo.valor ?? "").toString().replace(",", ".")) * 100) / 100;
  if (!Number.isFinite(valor) || valor < 1 || valor > 50000)
    throw new ErroHttp(400, "O valor do presente deve ficar entre R$ 1 e R$ 50.000.");

  const cotasBruto = Number(corpo.cotas);
  const cotas = Number.isFinite(cotasBruto) && cotasBruto >= 1 ? Math.round(cotasBruto) : null;

  return {
    nome,
    valor,
    imagem: validarImagem(corpo.imagem),
    cotas,
    ativo: corpo.ativo === undefined ? true : Boolean(corpo.ativo),
  };
}

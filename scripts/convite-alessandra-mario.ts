/**
 * Cria/atualiza o convite de casamento de Maria Alessandra & Mário Sérgio.
 * Dados vindos do material que a cliente mandou (16/01/2027, Picos/PI).
 *
 *   npm run convite:alessandra
 *
 * É idempotente: rodar de novo atualiza o evento e refaz a lista de presentes.
 *
 * Nasce como RASCUNHO de propósito — publicar é o passo pago, e quem decide
 * é o anfitrião no painel. Para ver o link no ar em desenvolvimento, troque
 * PUBLICAR para true.
 */
import { conectar, desconectar } from "@/lib/db";
import Evento from "@/models/Evento";
import Presente from "@/models/Presente";
import { TIPOS, foto } from "@/lib/tiposEvento";

const SLUG = "alessandra-e-mario";
const PUBLICAR = false;

/**
 * Dono do convite: o id da conta que vai editar e publicar a festa no painel.
 * Fica em variável de ambiente porque o id muda de banco para banco — sem ela
 * o evento nasce sem dono e só abre pela prévia de admin.
 *
 *   CONVITE_ANFITRIAO_ID=<id> npm run convite:alessandra
 */
const ANFITRIAO_ID = process.env.CONVITE_ANFITRIAO_ID || "";

/** Foto de alianças (Pexels, uso livre) — a capa que a cliente pediu. */
const CAPA_ALIANCAS =
  "https://images.pexels.com/photos/30392857/pexels-photo-30392857.jpeg?auto=compress&cs=tinysrgb&w=1200";

// 16/01/2027 às 17h (horário de Brasília)
const DATA = new Date("2027-01-16T17:00:00-03:00");

const evento = {
  slug: SLUG,
  tipo: "casamento" as const,
  ...(ANFITRIAO_ID ? { anfitriaoId: ANFITRIAO_ID } : {}),
  tema: "dourado",

  statusPublicacao: PUBLICAR ? ("publicado" as const) : ("rascunho" as const),
  publicado: PUBLICAR,
  planoContratado: PUBLICAR ? ("gratis" as const) : null,
  valor: 0,
  formaPagamento: PUBLICAR ? ("cortesia" as const) : null,
  publicadoEm: PUBLICAR ? new Date() : null,
  // Data do evento + 30 dias.
  expiraEm: new Date("2027-02-15T17:00:00-03:00"),

  titulo: "Casamento Maria Alessandra e Mário Sérgio",
  anfitrioes: ["Maria Alessandra", "Mário Sérgio"],
  iniciais: "AS",

  data: DATA,

  localPrincipal: {
    nome: "Capela de Santa Edwiges — Rua Francisco dos Santos Braga, nº 466, Bairro Jenipapo",
    mapa: "",
  },
  localSecundario: {
    nome: "Casa dos noivos — Rua Francisco Santos Braga, nº 931, Bairro Picos, Picos/PI",
    mapa: "",
  },

  // O WhatsApp de confirmação ainda não veio: até chegar, o convidado confirma
  // pelo formulário do próprio convite.
  modoRsvp: "formulario" as const,
  whatsappRsvp: "",
  mensagemRsvp: "",

  versiculo: "",
  versiculoRef: "",
  bencao: "Será uma alegria compartilhar esse dia com vocês!",
  familia: {
    grupo1: { titulo: "", nomes: [] as string[] },
    grupo2: { titulo: "", nomes: [] as string[] },
  },

  fotos: { topo: CAPA_ALIANCAS, meio: "", final: "" },

  acrescimoPercentual: 0,
  // A cliente pediu a lista "a partir de 200".
  valorLivre: { ativo: true, minimo: 200 },

  // Recebimento fica em branco: a chave Pix é do casal e entra pelo painel.
  pix: { chave: "", tipoChave: "aleatoria" as const, nomeRecebedor: "", cidade: "" },
  cartao: { modo: "nenhum" as const, link: "", repassarTaxa: false, taxaPercentual: 0 },
};

/** A foto de cada presente vem da sugestão de mesmo nome em `lib/tiposEvento`
 *  — a mesma que o anfitrião vê ao montar a lista pelo painel. Assim não há
 *  uma segunda lista de fotos para sair do lugar. */
const FOTOS = new Map(
  Object.values(TIPOS).flatMap((t) => t.sugestoesPresentes.map((s) => [s.nome, s.imagem] as const)),
);

function fotoDe(nome: string) {
  const imagem = FOTOS.get(nome);
  if (!imagem) throw new Error(`Sem sugestão com foto para "${nome}" em lib/tiposEvento.ts.`);
  return imagem;
}

/** Nenhum presente abaixo de R$ 200, como a cliente pediu.
 *
 *  Primeiro os dois da lua de mel, depois a casa em ordem de valor. Quem traz
 *  `imagem` é presente que ainda não existe como sugestão da plataforma: a
 *  foto fica aqui para a lista sugerida de casamento continuar como está. */
const presentes: { nome: string; valor: number; cotas?: number; imagem?: string }[] = [
  { nome: "Cota da viagem de lua de mel", valor: 1000, cotas: 10 },
  { nome: "Jantar romântico na lua de mel", valor: 250 },
  { nome: "Geladeira nova", valor: 2500 },
  { nome: "Smart TV para a sala", valor: 1000, imagem: foto(3423817) },
  { nome: "Aspirador de pó robô", valor: 900, imagem: foto(7641488) },
  { nome: "Fogão de cinco bocas", valor: 800, imagem: foto(25852330) },
  { nome: "Colchão de casal", valor: 750, imagem: foto(7598137) },
  { nome: "Conjunto de mesa e cadeiras", valor: 750, imagem: foto(4119832) },
  { nome: "Micro-ondas", valor: 700 },
  { nome: "Cafeteira expresso", valor: 700, imagem: foto(7162906) },
  { nome: "Jogo de panelas", valor: 600 },
  { nome: "Dia de spa para os noivos", valor: 500 },
  { nome: "Air fryer para o novo lar", valor: 450 },
  { nome: "Jogo de jantar", valor: 350 },
  { nome: "Jogo de cama casal", valor: 300 },
  { nome: "Liquidificador", valor: 250 },
  { nome: "Jogo de toalhas", valor: 200 },
  { nome: "Kit de utensílios de cozinha", valor: 200 },
];

async function main() {
  await conectar();

  const doc = await Evento.findOneAndUpdate(
    { slug: SLUG },
    { $set: evento },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
  );

  await Presente.deleteMany({ eventoId: doc._id });
  await Presente.insertMany(
    presentes.map((p, i) => ({
      ...p,
      eventoId: doc._id,
      ordem: i,
      ativo: true,
      imagem: p.imagem ?? fotoDe(p.nome),
      cotas: p.cotas ?? null,
    }))
  );

  console.log(`✔ Convite "${SLUG}" criado/atualizado com ${presentes.length} presentes.`);
  console.log(`  Situação:  ${evento.statusPublicacao}`);
  console.log(`  Dono:      ${ANFITRIAO_ID || "nenhum (só a prévia de admin abre)"}`);
  console.log(`  Prévia:    /previa/${doc._id}`);
  console.log(`  Convite:   /${SLUG}`);
  console.log(`  Presentes: /${SLUG}/presentes`);
}

main()
  .catch((erro) => {
    console.error("✖ Falha ao criar o convite:", erro);
    process.exitCode = 1;
  })
  .finally(() => desconectar());

/**
 * Popula o banco com o evento de exemplo "talita-e-kel".
 * Os dados vieram do antigo `config/evento.ts` (convite único), agora no MongoDB.
 *
 *   npm run seed
 *
 * É idempotente: rodar de novo atualiza o evento e recria a lista de presentes.
 */
import { conectar, desconectar } from "@/lib/db";
import Evento from "@/models/Evento";
import Presente from "@/models/Presente";

const SLUG = "talita-e-kel";

const evento = {
  slug: SLUG,
  tipo: "casamento" as const,
  tema: "classico-rosa",

  // Publicado de graça (cortesia do seed): statusPublicacao é a regra, e
  // `publicado` é só o espelho dela — ver lib/publicacao.ts.
  statusPublicacao: "publicado" as const,
  publicado: true,
  planoContratado: "gratis" as const,
  valor: 0,
  formaPagamento: "cortesia" as const,
  publicadoEm: new Date(),
  // Data do evento + 30 dias.
  expiraEm: new Date("2026-11-21T19:00:00-03:00"),

  titulo: "Casamento Talita e Kel",
  anfitrioes: ["Talita", "Kel"],
  iniciais: "TK",

  // 22/10/2026 às 19h (horário de Brasília)
  data: new Date("2026-10-22T19:00:00-03:00"),

  localPrincipal: {
    nome: "Capela São José - Bom Jesus",
    mapa: "https://maps.app.goo.gl/LwKty6hvNKpCsQPL8",
  },
  localSecundario: {
    nome: "Santa Rosa Clube",
    mapa: "https://maps.app.goo.gl/J5v2EJ3KJ4NREP3j7",
  },

  whatsappRsvp: "5588996406673",
  mensagemRsvp:
    "Olá! Quero confirmar presença no casamento da Talita & Kel! 💕 Meu nome e acompanhante(s):",

  versiculo:
    '"Assim, eles já não são dois, mas sim uma só carne. Portanto, o que Deus uniu, ninguém o separe"',
  versiculoRef: "Mateus 19:6",
  bencao: "Com a bênção de Deus e de seus pais",
  familia: {
    grupo1: { titulo: "", nomes: ["Hosana Araújo", "Cleumir Carlos"] },
    grupo2: { titulo: "", nomes: ["Socorro", "João Bosco"] },
  },

  fotos: { topo: "/fotos/foto1.jpg", meio: "/fotos/foto2.jpg", final: "/fotos/foto3.jpg" },

  acrescimoPercentual: 0,
  valorLivre: { ativo: true, minimo: 30 },

  // Recebimento de exemplo: chave Pix aleatória (UUID) de teste, para o fluxo
  // do convidado funcionar de ponta a ponta em desenvolvimento. O QR gerado é
  // válido como BR Code, mas a chave não existe em banco nenhum.
  pix: {
    chave: "123e4567-e12b-12d1-a456-426655440000",
    tipoChave: "aleatoria" as const,
    nomeRecebedor: "Talita Souza",
    cidade: "Juazeiro do Norte",
  },
  cartao: { modo: "nenhum" as const, link: "", repassarTaxa: false, taxaPercentual: 0 },
};

/** `cotas` divide o presente em partes; null = quantas pessoas quiserem. */
const presentes: { nome: string; valor: number; cotas?: number }[] = [
  { nome: "Jantar romântico na lua de mel", valor: 250 },
  { nome: "Passeio de barco na lua de mel", valor: 350 },
  { nome: "Air fryer para o novo lar", valor: 450 },
  { nome: "Café da manhã especial", valor: 120 },
  { nome: "Jogo de cama casal", valor: 300 },
  { nome: "Jogo de panelas", valor: 600 },
  { nome: "Dia de spa para os noivos", valor: 500 },
  { nome: "Cota da viagem de lua de mel", valor: 1000, cotas: 10 },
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
      imagem: "",
      cotas: p.cotas ?? null,
    }))
  );

  console.log(`✔ Evento "${SLUG}" criado/atualizado com ${presentes.length} presentes.`);
  console.log(`  Convite:   /${SLUG}`);
  console.log(`  Presentes: /${SLUG}/presentes`);
}

main()
  .catch((erro) => {
    console.error("✖ Falha no seed:", erro);
    process.exitCode = 1;
  })
  .finally(() => desconectar());

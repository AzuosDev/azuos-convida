/**
 * Cria/atualiza o convite de exemplo do tema dourado — o que o botão
 * "Ver um convite de exemplo" da página inicial abre.
 *
 *   npm run exemplo:dourado
 *
 * É idempotente: rodar de novo atualiza o evento e refaz a lista de presentes.
 *
 * Tudo aqui é inventado. O desenho veio do convite de um cliente, mas nenhum
 * dado dele entra: nomes, endereços, data, recado e chave Pix são de mentira.
 * Endereço de verdade, então, nunca — é a casa de uma família, e a página
 * fica aberta para qualquer um.
 */
import { conectar, desconectar } from "@/lib/db";
import Evento from "@/models/Evento";
import Presente from "@/models/Presente";
import { TIPOS } from "@/lib/tiposEvento";

const SLUG = "helena-e-rafael";

/** Foto de alianças (Pexels, uso livre). */
const CAPA_ALIANCAS =
  "https://images.pexels.com/photos/30392857/pexels-photo-30392857.jpeg?auto=compress&cs=tinysrgb&w=1200";

// Sábado, 18/09/2027 às 17h (horário de Brasília).
const DATA = new Date("2027-09-18T17:00:00-03:00");

const evento = {
  slug: SLUG,
  tipo: "casamento" as const,
  tema: "dourado",

  // Publicado de graça (cortesia do exemplo): statusPublicacao é a regra, e
  // `publicado` é só o espelho dela — ver lib/publicacao.ts.
  statusPublicacao: "publicado" as const,
  publicado: true,
  planoContratado: "gratis" as const,
  valor: 0,
  formaPagamento: "cortesia" as const,
  publicadoEm: new Date(),
  // Data do evento + 30 dias.
  expiraEm: new Date("2027-10-18T17:00:00-03:00"),

  titulo: "Casamento Helena e Rafael",
  anfitrioes: ["Helena", "Rafael"],
  iniciais: "HR",

  data: DATA,

  // Locais inventados, sem rua nem número: o exemplo mostra o formato, não
  // manda ninguém para a porta de uma casa.
  localPrincipal: { nome: "Capela Nossa Senhora das Graças", mapa: "" },
  localSecundario: { nome: "Espaço Jardim das Oliveiras", mapa: "" },

  // Sem telefone de ninguém no exemplo: a confirmação vai pelo formulário do
  // próprio convite.
  modoRsvp: "formulario" as const,
  whatsappRsvp: "",
  mensagemRsvp: "",

  versiculo: "",
  versiculoRef: "",
  bencao: "Vai ser uma alegria ter você com a gente nesse dia!",
  familia: {
    grupo1: { titulo: "", nomes: [] as string[] },
    grupo2: { titulo: "", nomes: [] as string[] },
  },

  fotos: { topo: CAPA_ALIANCAS, meio: "", final: "" },

  acrescimoPercentual: 0,
  valorLivre: { ativo: true, minimo: 50 },

  // Chave Pix aleatória (UUID) de teste, para o fluxo do convidado funcionar
  // de ponta a ponta. O QR vale como BR Code, mas a chave não existe em banco
  // nenhum — e o nome do recebedor é inventado.
  pix: {
    chave: "123e4567-e12b-12d1-a456-426655440000",
    tipoChave: "aleatoria" as const,
    nomeRecebedor: "Helena Martins",
    cidade: "Fortaleza",
  },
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

/** Valores variados de propósito: o exemplo serve para mostrar como a lista
 *  fica, da cota de R$ 100 ao presente grande. */
const presentes: { nome: string; valor: number; cotas?: number }[] = [
  { nome: "Cota da viagem de lua de mel", valor: 1000, cotas: 10 },
  { nome: "Geladeira nova", valor: 2500 },
  { nome: "Micro-ondas", valor: 700 },
  { nome: "Jogo de panelas", valor: 600 },
  { nome: "Dia de spa para os noivos", valor: 500 },
  { nome: "Air fryer para o novo lar", valor: 450 },
  { nome: "Jogo de jantar", valor: 350 },
  { nome: "Jogo de cama casal", valor: 300 },
  { nome: "Jantar romântico na lua de mel", valor: 250 },
  { nome: "Jogo de toalhas", valor: 200 },
  { nome: "Café da manhã especial", valor: 120 },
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
      imagem: fotoDe(p.nome),
      cotas: p.cotas ?? null,
    }))
  );

  console.log(`✔ Exemplo "${SLUG}" criado/atualizado com ${presentes.length} presentes.`);
  console.log(`  Convite:   /${SLUG}`);
  console.log(`  Presentes: /${SLUG}/presentes`);
}

main()
  .catch((erro) => {
    console.error("✖ Falha no exemplo:", erro);
    process.exitCode = 1;
  })
  .finally(() => desconectar());

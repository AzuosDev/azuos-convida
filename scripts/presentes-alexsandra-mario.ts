/**
 * Acrescenta presentes à lista do convite de Maria Alexsandra & Mário Sérgio,
 * que já está publicado e é editado pelo painel.
 *
 *   npm run presentes:alexsandra
 *
 * Só acrescenta. Não cria evento, não apaga presente, não mexe em nada que
 * já esteja lá — nem no valor, nem na ordem, nem na foto. Presente cujo nome
 * já existe na lista é pulado, então rodar de novo não duplica.
 *
 * O convite é procurado pelo slug, mas o anfitrião pode trocar o slug no
 * painel a qualquer momento (foi o que aconteceu aqui). Se o nome mudar de
 * novo, passe o atual:
 *
 *   PRESENTES_SLUG=<slug> npm run presentes:alexsandra
 *
 * Sem evento com esse slug o script para e não escreve nada — de propósito:
 * criar um convite paralelo é exatamente o erro que ele existe para evitar.
 */
import { conectar, desconectar } from "@/lib/db";
import Evento from "@/models/Evento";
import Presente from "@/models/Presente";
import { foto } from "@/lib/tiposEvento";

const SLUG = process.env.PRESENTES_SLUG || "alexsandra-e-mario";

/** Nomes e valores definidos com o Felipe. Nenhum existe como sugestão da
 *  plataforma, então a foto (Pexels, uso livre) vem junto. */
const novos: { nome: string; valor: number; imagem: string }[] = [
  { nome: "Kit Churrasqueira", valor: 1000, imagem: foto(37030068) },
  { nome: "Aspirador robô", valor: 900, imagem: foto(7641488) },
  { nome: "Fogão de cinco bocas", valor: 800, imagem: foto(25852330) },
  { nome: "Batedeira", valor: 750, imagem: foto(6996340) },
  { nome: "Cafeteira expresso", valor: 700, imagem: foto(7162906) },
];

async function main() {
  await conectar();

  const evento = await Evento.findOne({ slug: SLUG });
  if (!evento) {
    throw new Error(
      `Nenhum convite com o slug "${SLUG}". Confira o endereço no painel e ` +
        `rode de novo com PRESENTES_SLUG=<slug>.`
    );
  }

  const jaTem = new Set(
    (await Presente.find({ eventoId: evento._id }, { nome: 1 }).lean()).map((p) => p.nome)
  );
  const ultima = await Presente.findOne({ eventoId: evento._id }).sort({ ordem: -1 }).lean();
  let ordem = (ultima?.ordem ?? -1) + 1;

  const aEntrar = novos.filter((p) => !jaTem.has(p.nome));
  if (aEntrar.length) {
    await Presente.insertMany(
      aEntrar.map((p) => ({ ...p, eventoId: evento._id, ordem: ordem++, cotas: null, ativo: true }))
    );
  }

  console.log(`✔ Convite "${SLUG}" (${evento._id})`);
  for (const p of novos) {
    const entrou = aEntrar.includes(p);
    console.log(`  ${entrou ? "+" : "·"} ${p.nome} — R$ ${p.valor}${entrou ? "" : " (já estava lá)"}`);
  }
  console.log(`  Lista agora com ${await Presente.countDocuments({ eventoId: evento._id })} presentes.`);
}

main()
  .catch((erro) => {
    console.error("✖ Falha:", erro instanceof Error ? erro.message : erro);
    process.exitCode = 1;
  })
  .finally(() => desconectar());

/**
 * Lista as festas que não têm como receber presente (Fase 2.5).
 *
 *   npm run conferir:recebimento
 *
 * A partir desta fase o presente vai direto para o Pix do anfitrião, então um
 * convite publicado ANTES da fase está no ar sem chave Pix: o convidado abre a
 * lista e não consegue presentear. Nenhum script resolve isso sozinho — a
 * chave é do anfitrião e só ele pode informá-la. Este relatório diz com quem
 * falar, pelo WhatsApp que já está na conta.
 *
 * Não escreve nada no banco: só lê e imprime.
 */
import { contaMpConectada } from "@/lib/contaMercadoPago";
import { conectar, desconectar } from "@/lib/db";
import { recebimentoPendente } from "@/lib/recebimento";
import { situacaoDoEvento } from "@/lib/publicacao";
import { telefoneExibicao } from "@/lib/telefone";
import Evento from "@/models/Evento";
import Usuario from "@/models/Usuario";

async function main() {
  await conectar();

  const eventos = await Evento.find({}).sort({ createdAt: -1 }).lean();

  // A festa no modo "mercadopago" depende da conta do anfitrião, que não está
  // no documento do evento: resolve uma vez por anfitrião.
  const conectadas = new Map<string, boolean>();
  const pendencias = await Promise.all(
    eventos.map(async (e) => {
      const dono = String(e.anfitriaoId ?? "");
      if (dono && !conectadas.has(dono)) conectadas.set(dono, await contaMpConectada(dono));
      return recebimentoPendente(e as Record<string, any>, conectadas.get(dono) ?? false);
    })
  );
  const semRecebimento = eventos.filter((_, i) => pendencias[i]);

  if (!semRecebimento.length) {
    console.log("✔ Todas as festas têm Pix ou cartão configurado.");
    return;
  }

  const contas = new Map<string, { nome: string; email: string; telefone: string }>();
  const docs = await Usuario.find({
    _id: { $in: semRecebimento.map((e) => String(e.anfitriaoId ?? "")).filter(Boolean) },
  })
    .select("nome email telefone")
    .lean();
  for (const c of docs)
    contas.set(String(c._id), {
      nome: String(c.nome ?? ""),
      email: String(c.email ?? ""),
      telefone: String(c.telefone ?? ""),
    });

  // Quem está no ar vem primeiro: é o caso urgente.
  const noAr = semRecebimento.filter((e) => situacaoDoEvento(e as Record<string, any>) === "publicado");
  const resto = semRecebimento.filter((e) => !noAr.includes(e));

  const imprimir = (titulo: string, lista: typeof semRecebimento) => {
    if (!lista.length) return;
    console.log(`\n${titulo} (${lista.length})`);
    for (const evento of lista) {
      const conta = contas.get(String(evento.anfitriaoId ?? ""));
      console.log(
        `  /${evento.slug} — ${conta?.nome || "sem anfitrião"} ` +
          `<${conta?.email || "?"}> ${telefoneExibicao(conta?.telefone ?? "")}`
      );
    }
  };

  imprimir("⚠ PUBLICADAS sem como receber presente", noAr);
  imprimir("· Rascunhos sem recebimento (normal: ainda estão sendo montados)", resto);

  console.log(
    "\nO anfitrião resolve em Painel > a festa > Recebimento, com a chave Pix dele."
  );
}

main()
  .catch((erro) => {
    console.error("✖ Falha ao conferir:", erro);
    process.exitCode = 1;
  })
  .finally(() => desconectar());

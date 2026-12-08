/**
 * Põe os eventos antigos no modelo de publicação paga (Fase 2.3).
 *
 *   npm run migrar:publicacao
 *
 * O que faz, só em quem ainda não tem `statusPublicacao`:
 *   - `publicado: true`  -> statusPublicacao "publicado" como cortesia (ninguém
 *     pagou pelo que já estava no ar). A validade sai da data da festa, mas
 *     nunca para trás: um convite que estava no ar NÃO sai do ar por causa da
 *     migração — no pior caso ele ganha o prazo cheio contado de hoje.
 *   - `publicado: false` -> statusPublicacao "rascunho"
 *
 * É idempotente: rodar de novo não mexe em quem já foi migrado.
 */
import { lerConfigGeral } from "@/lib/configGeral";
import { conectar, desconectar } from "@/lib/db";
import { calcularExpiraEm, sincronizarEspelho } from "@/lib/publicacao";
import Evento from "@/models/Evento";

async function main() {
  await conectar();
  const config = await lerConfigGeral();

  const pendentes = await Evento.find({ statusPublicacao: { $exists: false } });

  if (!pendentes.length) {
    console.log("✔ Nada a migrar: todos os eventos já têm statusPublicacao.");
    return;
  }

  let publicados = 0;
  let rascunhos = 0;

  for (const evento of pendentes) {
    if (evento.publicado) {
      evento.statusPublicacao = "publicado";
      evento.publicadoEm = evento.publicadoEm ?? (evento.createdAt as Date) ?? new Date();
      const pelaFesta = calcularExpiraEm(evento.data, config.diasAposEvento);
      const deHoje = calcularExpiraEm(new Date(), config.diasAposEvento);
      evento.expiraEm =
        evento.expiraEm ?? (pelaFesta > deHoje ? pelaFesta : deHoje);
      evento.formaPagamento = evento.formaPagamento ?? "cortesia";
      evento.valor = Number(evento.valor ?? 0);
      publicados++;
    } else {
      evento.statusPublicacao = "rascunho";
      rascunhos++;
    }
    // `publicado` é só o espelho de quem está no ar: deixa os dois de acordo.
    sincronizarEspelho(evento);
    await evento.save();
  }

  console.log(`✔ ${publicados} publicado(s) e ${rascunhos} rascunho(s) migrados.`);
}

main()
  .catch((erro) => {
    console.error("✖ Falha na migração:", erro);
    process.exitCode = 1;
  })
  .finally(() => desconectar());

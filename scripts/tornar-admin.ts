/**
 * Promove (ou rebaixa) uma conta para admin da Azuos.
 *
 *   npm run admin -- azuos.org@gmail.com
 *   npm run admin -- azuos.org@gmail.com --remover
 *
 * A conta precisa existir — crie antes pelo cadastro do site ou pelo
 * `npm run usuario`. É idempotente: rodar de novo não muda nada.
 */
import { conectar, desconectar } from "@/lib/db";
import Usuario from "@/models/Usuario";

async function principal() {
  const email = process.argv.slice(2).find((a) => !a.startsWith("--"));
  const remover = process.argv.includes("--remover");

  if (!email) {
    console.error("Uso: npm run admin -- email@dominio.com [--remover]");
    process.exit(1);
  }

  await conectar();

  const conta = await Usuario.findOneAndUpdate(
    { email: email.toLowerCase().trim() },
    { $set: { papel: remover ? "anfitriao" : "admin" } },
    { returnDocument: "after" }
  );

  if (!conta) {
    console.error(
      `Nenhuma conta com o e-mail ${email}. Crie primeiro: npm run usuario -- ${email} "senha" "Nome"`
    );
    await desconectar();
    process.exit(1);
  }

  console.log(`${conta.email} agora é ${conta.papel}.`);
  await desconectar();
}

principal().catch(async (erro) => {
  console.error(erro);
  await desconectar();
  process.exit(1);
});

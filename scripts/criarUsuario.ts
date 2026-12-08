/**
 * Cria (ou atualiza) uma conta de anfitrião direto no banco.
 * Serve para a conta da própria Azuos, sem passar pela tela de cadastro.
 *
 *   npm run usuario -- email@dominio.com "senha" "Nome" --pro
 *
 * A senha vem pelo argumento, nunca escrita neste arquivo: assim ela não entra
 * no git. É idempotente — rodar de novo troca a senha e o plano do mesmo e-mail.
 */
import { conectar, desconectar } from "@/lib/db";
import { criarHash, validarSenha } from "@/lib/senha";
import Usuario from "@/models/Usuario";

async function principal() {
  const argumentos = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  const [email, senha] = argumentos;
  // O nome pode vir em várias palavras ("Azuos Dev"): junta o que sobrou.
  const nome = argumentos.slice(2).join(" ");
  const pro = process.argv.includes("--pro");

  if (!email || !senha) {
    console.error('Uso: npm run usuario -- email@dominio.com "senha" "Nome" [--pro]');
    process.exit(1);
  }

  const problema = validarSenha(senha);
  if (problema) {
    console.error(problema);
    process.exit(1);
  }

  await conectar();

  const senhaHash = await criarHash(senha);
  const conta = await Usuario.findOneAndUpdate(
    { email: email.toLowerCase().trim() },
    {
      $set: {
        senhaHash,
        plano: pro ? "pro" : "gratis",
        ...(nome ? { nome } : {}),
      },
      $addToSet: { provedores: "credenciais" },
      $setOnInsert: { email: email.toLowerCase().trim() },
    },
    { upsert: true, returnDocument: "after" }
  );

  console.log(`Conta pronta: ${conta.email} · plano ${conta.plano} · id ${conta._id}`);
  await desconectar();
}

principal().catch(async (erro) => {
  console.error(erro);
  await desconectar();
  process.exit(1);
});

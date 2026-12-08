// Cadastro com e-mail e senha. Rota pública.
import { NextResponse } from "next/server";
import { conectar } from "@/lib/db";
import { ErroHttp } from "@/lib/erro";
import { limitarPorIp } from "@/lib/limiteTaxa";
import { executar } from "@/lib/painel";
import { criarHash, validarSenha } from "@/lib/senha";
import { normalizarTelefone } from "@/lib/telefone";
import Usuario from "@/models/Usuario";

export async function POST(req: Request) {
  return executar(async () => {
    // Rota pública e de escrita: segura a criação de contas em série.
    limitarPorIp(req, "cadastrar", { maximo: 5, segundos: 300 });

    const corpo = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const nome = String(corpo.nome ?? "").trim().slice(0, 80);
    const email = String(corpo.email ?? "").trim().toLowerCase().slice(0, 160);
    const senha = String(corpo.senha ?? "");
    // O WhatsApp é obrigatório: é por ele que a Azuos fala sobre a publicação.
    const telefone = normalizarTelefone(corpo.telefone, true);

    if (nome.length < 2) throw new ErroHttp(400, "Informe seu nome.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ErroHttp(400, "E-mail inválido.");
    const erroSenha = validarSenha(senha);
    if (erroSenha) throw new ErroHttp(400, erroSenha);

    await conectar();
    const existente = await Usuario.findOne({ email }).lean();
    if (existente) {
      if (existente.senhaHash)
        throw new ErroHttp(409, "Já existe uma conta com este e-mail. Faça login.");
      // Conta criada pelo Google: define a senha e passa a aceitar os dois logins.
      await Usuario.updateOne(
        { _id: existente._id },
        {
          $set: { senhaHash: await criarHash(senha), telefone },
          $addToSet: { provedores: "credenciais" },
        }
      );
      return NextResponse.json({ ok: true });
    }

    await Usuario.create({
      nome,
      email,
      telefone,
      senhaHash: await criarHash(senha),
      plano: "gratis",
      provedores: ["credenciais"],
    });

    return NextResponse.json({ ok: true }, { status: 201 });
  });
}

"use client";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { useState } from "react";
import { mensagemErro, pedirJson } from "@/lib/clienteApi";
import BotaoGoogle from "./BotaoGoogle";
import s from "./painel.module.css";

export default function FormularioCadastrar({
  destino,
  google,
  minimoSenha,
}: {
  destino: string;
  google: boolean;
  minimoSenha: number;
}) {
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [telefone, setTelefone] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  async function enviar(evento: React.FormEvent) {
    evento.preventDefault();
    setCarregando(true);
    setErro("");
    try {
      await pedirJson("/api/cadastrar", "POST", { nome, email, telefone, senha });
      const resultado = await signIn("credentials", { email, senha, redirect: false });
      if (resultado?.error) throw new Error("Conta criada, mas o login falhou. Tente entrar.");
      window.location.href = destino;
    } catch (e) {
      setErro(mensagemErro(e));
      setCarregando(false);
    }
  }

  return (
    <form className={s.campos} onSubmit={enviar}>
      {google && (
        <>
          <BotaoGoogle destino={destino} />
          <div className={s.separador}>ou</div>
        </>
      )}

      <div className={s.campo}>
        <label htmlFor="nome">Seu nome</label>
        <input
          id="nome"
          autoComplete="name"
          required
          value={nome}
          onChange={(e) => setNome(e.target.value)}
        />
      </div>

      <div className={s.campo}>
        <label htmlFor="email">E-mail</label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>

      <div className={s.campo}>
        <label htmlFor="telefone">WhatsApp</label>
        <input
          id="telefone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="(88) 99640-6673"
          required
          value={telefone}
          onChange={(e) => setTelefone(e.target.value)}
        />
        <p className={s.ajuda}>Com DDD. É por aqui que a gente fala com você sobre a publicação.</p>
      </div>

      <div className={s.campo}>
        <label htmlFor="senha">Senha</label>
        <input
          id="senha"
          type="password"
          autoComplete="new-password"
          required
          minLength={minimoSenha}
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
        />
        <p className={s.ajuda}>Pelo menos {minimoSenha} caracteres.</p>
      </div>

      {erro && <p className={s.erro}>{erro}</p>}

      <button className={s.botao} disabled={carregando}>
        <span>{carregando ? "Criando conta..." : "Criar minha conta"}</span>
      </button>

      <p className={s.rodapeLink}>
        Já tem conta? <Link href="/entrar">Entrar</Link>
      </p>
    </form>
  );
}

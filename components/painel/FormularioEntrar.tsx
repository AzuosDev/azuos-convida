"use client";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { useState } from "react";
import BotaoGoogle from "./BotaoGoogle";
import s from "./painel.module.css";

export default function FormularioEntrar({
  destino,
  google,
}: {
  destino: string;
  google: boolean;
}) {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  async function enviar(evento: React.FormEvent) {
    evento.preventDefault();
    setCarregando(true);
    setErro("");

    const resultado = await signIn("credentials", { email, senha, redirect: false });
    if (resultado?.error) {
      setErro("E-mail ou senha incorretos.");
      setCarregando(false);
      return;
    }
    // Recarrega pelo servidor para já valer o cookie da sessão.
    window.location.href = destino;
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
        <label htmlFor="senha">Senha</label>
        <input
          id="senha"
          type="password"
          autoComplete="current-password"
          required
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
        />
      </div>

      {erro && <p className={s.erro}>{erro}</p>}

      <button className={s.botao} disabled={carregando}>
        <span>{carregando ? "Entrando..." : "Entrar"}</span>
      </button>

      <p className={s.rodapeLink}>
        Ainda não tem conta? <Link href="/cadastrar">Criar conta grátis</Link>
      </p>
    </form>
  );
}

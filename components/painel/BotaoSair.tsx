"use client";
import { signOut } from "next-auth/react";
import s from "./painel.module.css";

export default function BotaoSair() {
  return (
    <button className={s.sair} onClick={() => signOut({ redirectTo: "/entrar" })}>
      Sair
    </button>
  );
}

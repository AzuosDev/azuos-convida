"use client";
// Alterna claro/escuro na plataforma. O claro é o padrão — o público é de
// festas, não de devs. A escolha fica no localStorage.
import { useEffect, useState } from "react";
import s from "./logo.module.css";

const CHAVE = "az-tema";

export default function AlternarTema() {
  const [escuro, setEscuro] = useState(false);

  // Lê o que o script do layout já aplicou no <html>, para o botão nascer certo.
  useEffect(() => {
    setEscuro(document.documentElement.dataset.tema === "escuro");
  }, []);

  function trocar() {
    const novo = !escuro;
    setEscuro(novo);
    document.documentElement.dataset.tema = novo ? "escuro" : "claro";
    try {
      localStorage.setItem(CHAVE, novo ? "escuro" : "claro");
    } catch {
      // Navegação privada sem storage: a troca vale só para esta visita.
    }
  }

  return (
    <button
      type="button"
      className={s.alternar}
      onClick={trocar}
      aria-pressed={escuro}
      title={escuro ? "Usar modo claro" : "Usar modo escuro"}
    >
      <span aria-hidden="true">{escuro ? "☀" : "☾"}</span>
      <span className={s.oculto}>{escuro ? "Usar modo claro" : "Usar modo escuro"}</span>
    </button>
  );
}

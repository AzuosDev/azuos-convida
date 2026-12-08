"use client";
// "Ver como anfitrião": abre a prévia do convite (somente leitura, nada é
// editável) e registra o acesso no LogAdmin antes de abrir.
import { useState } from "react";
import pa from "@/components/painel/painel.module.css";
import Icone from "@/components/plataforma/Icone";
import { pedirJson } from "@/lib/clienteApi";

export default function VerComoAnfitriao({ eventoId }: { eventoId: string }) {
  const [ocupado, setOcupado] = useState(false);

  async function abrir() {
    setOcupado(true);
    try {
      await pedirJson("/api/admin/ver-como", "POST", { eventoId });
    } catch {
      // O registro falhou, mas o suporte não pode ficar sem ver o convite.
    } finally {
      setOcupado(false);
      window.open(`/previa/${eventoId}`, "_blank", "noopener");
    }
  }

  return (
    <button
      type="button"
      className={`${pa.botao} ${pa.fantasma} ${pa.pequeno}`}
      disabled={ocupado}
      onClick={abrir}
    >
      <Icone nome="olho" />
      Ver como anfitrião
    </button>
  );
}

"use client";
// Ações do admin sobre uma festa: despublicar e bloquear/desbloquear.
// Bloquear exige motivo — o registro do admin precisa saber o porquê.
import { useRouter } from "next/navigation";
import { useState } from "react";
import pa from "@/components/painel/painel.module.css";
import Icone from "@/components/plataforma/Icone";
import { mensagemErro, pedirJson } from "@/lib/clienteApi";

export default function AcoesEvento({
  eventoId,
  publicado,
  bloqueado,
}: {
  eventoId: string;
  publicado: boolean;
  bloqueado: boolean;
}) {
  const router = useRouter();
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");

  async function enviar(corpo: Record<string, unknown>) {
    setOcupado(true);
    setErro("");
    try {
      await pedirJson(`/api/admin/eventos/${eventoId}`, "PATCH", corpo);
      router.refresh();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  }

  function alternarBloqueio() {
    if (bloqueado) {
      if (!confirm("Desbloquear esta festa? O anfitrião pode publicar de novo.")) return;
      void enviar({ bloqueado: false });
      return;
    }
    const motivo = prompt("Por que esta festa está sendo bloqueada? (ex: denúncia)", "")?.trim();
    if (motivo === undefined) return;
    if (!motivo) {
      setErro("Escreva o motivo do bloqueio.");
      return;
    }
    void enviar({ bloqueado: true, motivo });
  }

  return (
    <>
      {publicado && !bloqueado && (
        <button
          type="button"
          className={`${pa.botao} ${pa.secundario} ${pa.pequeno}`}
          disabled={ocupado}
          onClick={() => {
            if (confirm("Despublicar esta festa? O link sai do ar.")) void enviar({ publicado: false });
          }}
        >
          Despublicar
        </button>
      )}

      <button
        type="button"
        className={`${pa.botao} ${pa.pequeno} ${bloqueado ? pa.secundario : pa.perigo}`}
        disabled={ocupado}
        onClick={alternarBloqueio}
      >
        <Icone nome="escudo" />
        {bloqueado ? "Desbloquear" : "Bloquear"}
      </button>

      {erro && <p className={pa.erro}>{erro}</p>}
    </>
  );
}

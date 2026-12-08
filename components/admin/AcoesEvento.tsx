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
  expirado,
}: {
  eventoId: string;
  publicado: boolean;
  bloqueado: boolean;
  /** Publicado, mas já fora do ar: o botão de validade vira a ação principal */
  expirado?: boolean;
}) {
  const router = useRouter();
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");

  async function enviar(corpo: Record<string, unknown>, rota = "eventos") {
    setOcupado(true);
    setErro("");
    try {
      await pedirJson(`/api/admin/${rota}/${eventoId}`, "PATCH", corpo);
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

  /** Estica a validade do convite (ex: a festa foi adiada). */
  function estender() {
    const resposta = prompt("Estender a validade do convite por quantos dias?", "30")?.trim();
    if (!resposta) return;
    const dias = Number(resposta);
    if (!Number.isFinite(dias) || dias < 1) {
      setErro("Informe um número de dias.");
      return;
    }
    void enviar({ acao: "estender", dias }, "pedidos");
  }

  return (
    <>
      {(publicado || expirado) && !bloqueado && (
        <button
          type="button"
          className={`${pa.botao} ${expirado ? "" : pa.fantasma} ${pa.pequeno}`}
          disabled={ocupado}
          onClick={estender}
        >
          <Icone nome="relogio" />
          {expirado ? "Voltar ao ar" : "Estender validade"}
        </button>
      )}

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

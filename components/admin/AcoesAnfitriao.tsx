"use client";
// Ações do admin sobre uma conta: mudar plano (com validade) e bloquear.
// Quem valida é o servidor — aqui só montamos o pedido e mostramos a resposta.
import { useRouter } from "next/navigation";
import { useState } from "react";
import pa from "@/components/painel/painel.module.css";
import Icone from "@/components/plataforma/Icone";
import { mensagemErro, pedirJson } from "@/lib/clienteApi";
import type { Plano } from "@/models/Usuario";
import s from "./admin.module.css";

export default function AcoesAnfitriao({
  usuarioId,
  plano,
  planoValidade,
  bloqueado,
  motivoBloqueio,
}: {
  usuarioId: string;
  plano: Plano;
  /** "2026-12-31" ou "" */
  planoValidade: string;
  bloqueado: boolean;
  motivoBloqueio: string;
}) {
  const router = useRouter();
  const [planoEscolhido, setPlanoEscolhido] = useState<Plano>(plano);
  const [validade, setValidade] = useState(planoValidade);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [recado, setRecado] = useState("");

  async function enviar(corpo: Record<string, unknown>, sucesso: string) {
    setOcupado(true);
    setErro("");
    setRecado("");
    try {
      await pedirJson(`/api/admin/anfitrioes/${usuarioId}`, "PATCH", corpo);
      setRecado(sucesso);
      router.refresh();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  }

  function alternarBloqueio() {
    if (bloqueado) {
      if (!confirm("Desbloquear esta conta? O anfitrião volta a entrar no painel.")) return;
      void enviar({ bloqueado: false }, "Conta desbloqueada.");
      return;
    }
    const motivo = prompt("Por que esta conta está sendo bloqueada?", "")?.trim();
    if (motivo === undefined) return;
    if (!motivo) {
      setErro("Escreva o motivo do bloqueio.");
      return;
    }
    void enviar({ bloqueado: true, motivo }, "Conta bloqueada.");
  }

  return (
    <div className={s.formPlano}>
      <div className={s.formPlanoTopo}>
        <Icone nome="cartao" />
        <span className={s.chaveePlano}>Plano da conta</span>
      </div>

      <div className={s.dupla}>
        <label className={pa.campo}>
          <span className={pa.rotulo}>Plano</span>
          <select
            value={planoEscolhido}
            onChange={(e) => setPlanoEscolhido(e.target.value as Plano)}
            disabled={ocupado}
          >
            <option value="gratis">Grátis</option>
            <option value="pro">Pro</option>
          </select>
        </label>

        <label className={pa.campo}>
          <span className={pa.rotulo}>Vale até</span>
          <input
            type="date"
            value={validade}
            onChange={(e) => setValidade(e.target.value)}
            disabled={ocupado || planoEscolhido === "gratis"}
          />
        </label>
      </div>
      <p className={s.ajudaCampo}>
        Sem data, o plano Pro não expira. O plano grátis não usa validade.
      </p>

      <button
        type="button"
        className={`${pa.botao} ${pa.pequeno}`}
        disabled={ocupado}
        onClick={() =>
          enviar(
            { plano: planoEscolhido, planoValidade: planoEscolhido === "gratis" ? "" : validade },
            "Plano salvo."
          )
        }
      >
        <Icone nome="check" />
        Salvar plano
      </button>

      <div className={pa.divisor} />

      {bloqueado && motivoBloqueio && (
        <p className={pa.aviso}>Motivo do bloqueio: {motivoBloqueio}</p>
      )}

      <button
        type="button"
        className={`${pa.botao} ${pa.pequeno} ${bloqueado ? pa.secundario : pa.perigo}`}
        disabled={ocupado}
        onClick={alternarBloqueio}
      >
        <Icone nome="escudo" />
        {bloqueado ? "Desbloquear conta" : "Bloquear conta"}
      </button>

      {erro && <p className={pa.erro}>{erro}</p>}
      {recado && <p className={pa.sucesso}>{recado}</p>}
    </div>
  );
}

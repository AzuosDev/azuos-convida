"use client";
// Ações do admin sobre um pedido de publicação: confirmar, recusar e cortesia.
// Confirmar pede a forma de pagamento e aceita uma observação — tudo vai para
// o LogAdmin e para a Cobranca.
import { useRouter } from "next/navigation";
import { useState } from "react";
import pa from "@/components/painel/painel.module.css";
import Icone from "@/components/plataforma/Icone";
import { mensagemErro, pedirJson } from "@/lib/clienteApi";
import s from "./admin.module.css";

const FORMAS = [
  { chave: "pix", rotulo: "Pix" },
  { chave: "cartao", rotulo: "Cartão" },
  { chave: "transferencia", rotulo: "Transferência" },
  { chave: "dinheiro", rotulo: "Dinheiro" },
] as const;

export default function AcoesPedido({
  eventoId,
  codigoPedido,
  zapAnfitriao,
}: {
  eventoId: string;
  codigoPedido: string;
  zapAnfitriao: string;
}) {
  const router = useRouter();
  const [abrirForma, setAbrirForma] = useState(false);
  const [forma, setForma] = useState<string>("pix");
  const [observacao, setObservacao] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");

  async function enviar(corpo: Record<string, unknown>) {
    setOcupado(true);
    setErro("");
    try {
      await pedirJson(`/api/admin/pedidos/${eventoId}`, "PATCH", corpo);
      setAbrirForma(false);
      router.refresh();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <>
      {zapAnfitriao && (
        <a
          className={`${pa.botao} ${pa.fantasma} ${pa.pequeno}`}
          href={zapAnfitriao}
          target="_blank"
          rel="noopener"
        >
          <Icone nome="zap" />
          Abrir conversa
        </a>
      )}

      {abrirForma ? (
        <div className={s.caixaAcao}>
          <label className={pa.campo}>
            <span className={pa.rotulo}>Forma de pagamento</span>
            <select value={forma} onChange={(e) => setForma(e.target.value)}>
              {FORMAS.map((f) => (
                <option key={f.chave} value={f.chave}>
                  {f.rotulo}
                </option>
              ))}
            </select>
          </label>
          <label className={pa.campo}>
            <span className={pa.rotulo}>Observação (opcional)</span>
            <input
              value={observacao}
              onChange={(e) => setObservacao(e.target.value)}
              placeholder="ex: comprovante conferido"
            />
          </label>
          <div className={s.itemAcoes}>
            <button
              type="button"
              className={`${pa.botao} ${pa.pequeno}`}
              disabled={ocupado}
              onClick={() => void enviar({ acao: "confirmar", forma, observacao })}
            >
              {ocupado ? "Um instante..." : "Publicar agora"}
            </button>
            <button
              type="button"
              className={`${pa.botao} ${pa.fantasma} ${pa.pequeno}`}
              disabled={ocupado}
              onClick={() => setAbrirForma(false)}
            >
              Fechar
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          className={`${pa.botao} ${pa.pequeno}`}
          disabled={ocupado}
          onClick={() => setAbrirForma(true)}
        >
          <Icone nome="check" />
          Confirmar pagamento e publicar
        </button>
      )}

      <button
        type="button"
        className={`${pa.botao} ${pa.secundario} ${pa.pequeno}`}
        disabled={ocupado}
        onClick={() => {
          const motivo = prompt(
            `Publicar ${codigoPedido} como cortesia (valor zero)? Escreva o motivo:`,
            "cliente piloto"
          )?.trim();
          if (!motivo) return;
          void enviar({ acao: "cortesia", observacao: motivo });
        }}
      >
        <Icone nome="coracao" />
        Cortesia
      </button>

      <button
        type="button"
        className={`${pa.botao} ${pa.perigo} ${pa.pequeno}`}
        disabled={ocupado}
        onClick={() => {
          const motivo = prompt(
            `Recusar ou cancelar ${codigoPedido}? A festa volta a ser rascunho. Motivo:`,
            ""
          )?.trim();
          if (motivo === undefined || motivo === null) return;
          void enviar({ acao: "recusar", observacao: motivo });
        }}
      >
        Recusar
      </button>

      {erro && <p className={pa.erro}>{erro}</p>}
    </>
  );
}

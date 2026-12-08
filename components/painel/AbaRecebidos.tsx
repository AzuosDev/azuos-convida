"use client";
// Seção "Recebidos": os presentes que os convidados deram.
//
// Duas histórias na mesma lista, conforme a origem do presente:
//   Direto na conta  — Pix na chave do anfitrião ou link de cartão dele. A
//     Azuos não vê o extrato: o que chega é a declaração do convidado ("Já fiz
//     o Pix") e o anfitrião confirma olhando valor, nome e código.
//   Mercado Pago     — o webhook confirma sozinho quando o dinheiro cai. Fica
//     "Aguardando pagamento" enquanto o convidado não paga.
// Cancelar devolve a cota do presente, em qualquer um dos dois casos.
import { useRouter } from "next/navigation";
import { useState } from "react";
import Icone from "@/components/plataforma/Icone";
import { mensagemErro, pedirJson } from "@/lib/clienteApi";
import { brl } from "@/lib/formato";
import {
  ROTULO_METODO,
  ROTULO_ORIGEM,
  ROTULO_STATUS_PAGAMENTO,
  totaisRecebidos,
  type PagamentoPainel,
} from "@/lib/recebidos";
import s from "./painel.module.css";

type Filtro = "todos" | "pendente" | "informado" | "confirmado" | "cancelado";

const FILTROS: { chave: Filtro; rotulo: string }[] = [
  { chave: "todos", rotulo: "Todos" },
  { chave: "pendente", rotulo: "Aguardando" },
  { chave: "informado", rotulo: "A conferir" },
  { chave: "confirmado", rotulo: "Confirmados" },
  { chave: "cancelado", rotulo: "Cancelados" },
];

export default function AbaRecebidos({
  eventoId,
  pagamentos,
}: {
  eventoId: string;
  pagamentos: PagamentoPainel[];
}) {
  const router = useRouter();
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [ocupado, setOcupado] = useState("");
  const [erro, setErro] = useState("");

  const totais = totaisRecebidos(pagamentos);
  const lista = filtro === "todos" ? pagamentos : pagamentos.filter((p) => p.status === filtro);

  async function agir(id: string, acao: "confirmar" | "cancelar" | "reabrir") {
    if (acao === "cancelar" && !confirm("Cancelar este presente? A cota volta para a lista."))
      return;
    setOcupado(id);
    setErro("");
    try {
      await pedirJson(`/api/painel/eventos/${eventoId}/pagamentos/${id}`, "PATCH", { acao });
      router.refresh();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado("");
    }
  }

  if (!pagamentos.length)
    return (
      <div className={s.campos}>
        <p className={s.vazio}>
          Ninguém presenteou ainda. Quando um convidado pagar, o presente aparece aqui para você
          conferir no extrato e confirmar.
        </p>
      </div>
    );

  return (
    <div className={s.campos}>
      {erro && (
        <p className={s.erro} role="alert">
          {erro}
        </p>
      )}

      <div className={s.cartao}>
        {totais.pendenteQtd > 0 && (
          <div className={s.totalLinha}>
            <span>Aguardando pagamento ({totais.pendenteQtd})</span>
            <b>{brl(totais.pendenteValor)}</b>
          </div>
        )}
        <div className={s.totalLinha}>
          <span>A conferir ({totais.informadoQtd})</span>
          <b>{brl(totais.informadoValor)}</b>
        </div>
        <div className={s.totalLinha}>
          <span>Confirmado ({totais.confirmadoQtd})</span>
          <b className={s.valor}>{brl(totais.confirmadoValor)}</b>
        </div>
        <p className={s.ajuda}>
          O total da festa é o que está confirmado. Presente pelo Mercado Pago confirma sozinho
          quando o dinheiro cai; Pix na sua chave e link de cartão você confere no extrato e
          confirma aqui.
        </p>
      </div>

      <div className={s.filtrosRecebidos}>
        {FILTROS.map(({ chave, rotulo }) => (
          <button
            key={chave}
            type="button"
            className={`${s.botao} ${s.pequeno} ${filtro === chave ? "" : s.fantasma}`}
            onClick={() => setFiltro(chave)}
          >
            {rotulo}
          </button>
        ))}

        <a
          className={`${s.botao} ${s.secundario} ${s.pequeno}`}
          href={`/api/painel/eventos/${eventoId}/pagamentos/csv`}
        >
          <Icone nome="grafico" />
          Exportar CSV
        </a>
      </div>

      {lista.length === 0 ? (
        <p className={s.vazio}>Nada nesta aba.</p>
      ) : (
        <ul className={s.recebidos}>
          {lista.map((p) => (
            <li key={p.id} className={`${s.recebido} ${p.status === "cancelado" ? s.recebidoCancelado : ""}`}>
              <div className={s.recebidoTopo}>
                <div>
                  <b className={s.recebidoNome}>{p.convidadoNome}</b>
                  <span className={s.recebidoPresente}>{p.presenteNome}</span>
                </div>
                <b className={s.recebidoValor}>{brl(p.valor)}</b>
              </div>

              <p className={s.recebidoMeta}>
                <span className={`${s.chip} ${p.status === "confirmado" ? s.chipRoxo : ""}`}>
                  {ROTULO_STATUS_PAGAMENTO[p.status]}
                </span>
                <span>{ROTULO_METODO[p.metodo]}</span>
                {p.origem === "mercadopago" && <span>{ROTULO_ORIGEM.mercadopago}</span>}
                <span>{p.quando}</span>
                <code>{p.txid}</code>
              </p>

              {p.status === "pendente" && p.origem === "mercadopago" && (
                <p className={s.ajuda}>
                  O convidado abriu o pagamento. Quando o Mercado Pago aprovar, este presente
                  vira “Confirmado” sem você fazer nada.
                </p>
              )}

              {p.recado && <p className={s.recebidoRecado}>“{p.recado}”</p>}

              <div className={s.recebidoAcoes}>
                {p.status !== "confirmado" && (
                  <button
                    type="button"
                    className={`${s.botao} ${s.pequeno}`}
                    disabled={ocupado === p.id}
                    onClick={() => agir(p.id, "confirmar")}
                  >
                    <Icone nome="check" />
                    Confirmar recebimento
                  </button>
                )}

                {(p.status === "informado" || p.status === "pendente") && (
                  <button
                    type="button"
                    className={`${s.botao} ${s.fantasma} ${s.pequeno} ${s.perigo}`}
                    disabled={ocupado === p.id}
                    onClick={() => agir(p.id, "cancelar")}
                  >
                    Cancelar
                  </button>
                )}

                {(p.status === "confirmado" || p.status === "cancelado") && (
                  <button
                    type="button"
                    className={`${s.botao} ${s.fantasma} ${s.pequeno}`}
                    disabled={ocupado === p.id}
                    onClick={() => agir(p.id, "reabrir")}
                  >
                    Voltar para a conferir
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

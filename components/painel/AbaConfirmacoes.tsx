"use client";
// Seção "Confirmações": quem respondeu ao formulário do convite.
//
// Os números são os mesmos três de "Minhas festas" (mesma classe, mesma
// leitura): quantos confirmaram, quantas pessoas isso dá no total e quantos
// avisaram que não vão. A lista reaproveita o cartão da seção Recebidos — aqui
// não entra tabela nenhuma.
import { useState } from "react";
import Icone from "@/components/plataforma/Icone";
import { totaisConfirmacoes, type ConfirmacaoPainel } from "@/lib/rsvp";
import { linkWhatsapp } from "@/lib/telefone";
import s from "./painel.module.css";

/** Tira acento e caixa para a busca achar "João" digitando "joao". */
const simples = (texto: string) =>
  texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

export default function AbaConfirmacoes({
  eventoId,
  confirmacoes,
  modo,
  prazo,
}: {
  eventoId: string;
  confirmacoes: ConfirmacaoPainel[];
  /** Rótulo pronto do modo de confirmação escolhido em Dados da festa */
  modo: string;
  /** "22/10/2026" ou "" */
  prazo: string;
}) {
  const [busca, setBusca] = useState("");

  const totais = totaisConfirmacoes(confirmacoes);
  const procura = simples(busca.trim());
  const lista = procura
    ? confirmacoes.filter((c) =>
        [c.nome, c.telefone, c.mensagem, ...c.nomesAcompanhantes].some((campo) =>
          simples(campo).includes(procura),
        ),
      )
    : confirmacoes;

  return (
    <div className={s.campos}>
      <div className={s.cartao}>
        <p className={s.secaoTitulo}>Quem vem</p>
        <span className={s.numerosEvento}>
          <span>
            <span>Confirmaram</span>
            <b>{totais.vaoQtd || "—"}</b>
          </span>
          <span>
            <span>Pessoas no total</span>
            <b>{totais.pessoas || "—"}</b>
          </span>
          <span>
            <span>Não vão</span>
            <b>{totais.naoVaoQtd || "—"}</b>
          </span>
        </span>
        <p className={s.ajuda}>
          “Pessoas no total” soma quem confirmou e os acompanhantes que ele trouxe na resposta.
          Caminho da confirmação hoje: {modo} — você troca isso em Dados da festa.
          {prazo ? ` O convite aceita confirmação até ${prazo}.` : ""}
        </p>
      </div>

      {confirmacoes.length === 0 ? (
        <p className={s.vazio}>
          Ninguém confirmou ainda. Quando um convidado responder no convite, ele aparece aqui com
          telefone, acompanhantes e recado.
        </p>
      ) : (
        <>
          <div className={s.campo}>
            <label htmlFor="busca-confirmacoes">Buscar na lista</label>
            <input
              id="busca-confirmacoes"
              value={busca}
              placeholder="Nome, telefone ou recado"
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>

          <div className={s.filtrosRecebidos}>
            <span className={s.chip}>
              {lista.length === confirmacoes.length
                ? `${confirmacoes.length} ${confirmacoes.length === 1 ? "resposta" : "respostas"}`
                : `${lista.length} de ${confirmacoes.length}`}
            </span>

            <a
              className={`${s.botao} ${s.secundario} ${s.pequeno}`}
              href={`/api/painel/eventos/${eventoId}/confirmacoes/csv`}
            >
              <Icone nome="grafico" />
              Exportar CSV
            </a>
          </div>

          {lista.length === 0 ? (
            <p className={s.vazio}>Nenhuma resposta com esse texto.</p>
          ) : (
            <ul className={s.recebidos}>
              {lista.map((c) => (
                <li key={c.id} className={`${s.recebido} ${c.vai ? "" : s.recebidoCancelado}`}>
                  <div className={s.recebidoTopo}>
                    <div>
                      <b className={s.recebidoNome}>{c.nome}</b>
                      <span className={s.recebidoPresente}>
                        {c.vai
                          ? c.acompanhantes
                            ? `vem com ${c.acompanhantes} ${c.acompanhantes === 1 ? "acompanhante" : "acompanhantes"}`
                            : "vem sozinho"
                          : "não vai poder ir"}
                      </span>
                    </div>
                    <b className={s.recebidoValor}>{c.pessoas || "—"}</b>
                  </div>

                  <p className={s.recebidoMeta}>
                    <span className={`${s.chip} ${c.vai ? s.chipRoxo : ""}`}>
                      {c.vai ? "Confirmado" : "Não vai"}
                    </span>
                    {c.telefone && (
                      <a
                        className={s.textual}
                        href={linkWhatsapp(c.telefoneBruto)}
                        target="_blank"
                        rel="noopener"
                      >
                        {c.telefone}
                      </a>
                    )}
                    <span>{c.quando}</span>
                  </p>

                  {c.nomesAcompanhantes.length > 0 && (
                    <p className={s.ajuda}>Com: {c.nomesAcompanhantes.join(", ")}</p>
                  )}

                  {c.mensagem && <p className={s.recebidoRecado}>“{c.mensagem}”</p>}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

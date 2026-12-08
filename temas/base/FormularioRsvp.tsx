"use client";
// Confirmação de presença dentro do convite, com as cores do tema do evento
// (nunca com os tokens --az-* da plataforma).
//
// No celular sobe de baixo como modal; no desktop é uma folha centrada.
// Quem decide se este botão existe é o anfitrião (modoRsvp) — e o prazo, se
// houver, é conferido de novo no servidor, em /api/rsvp.
import { useState } from "react";
import { IconeCheck } from "@/components/Icones";
import { MAX_ACOMPANHANTES } from "@/lib/rsvp";
import type { EventoView } from "@/lib/tipos";
import s from "./tema.module.css";

type Props = {
  evento: EventoView;
  /** Prévia do anfitrião: o formulário abre, mas não grava nada. */
  previa?: boolean;
};

export default function FormularioRsvp({ evento, previa = false }: Props) {
  const [aberto, setAberto] = useState(false);
  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [vai, setVai] = useState<boolean | null>(null);
  const [quantidade, setQuantidade] = useState("0");
  const [nomes, setNomes] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [pronto, setPronto] = useState(false);

  const acompanhantes = Math.min(MAX_ACOMPANHANTES, Number(quantidade) || 0);

  function fechar() {
    if (enviando) return;
    setAberto(false);
    setErro("");
  }

  async function enviar() {
    if (nome.trim().length < 2) return setErro("Informe seu nome.");
    if (telefone.replace(/\D/g, "").length < 10)
      return setErro("Informe seu WhatsApp com DDD.");
    if (vai === null) return setErro("Diga se você vai poder ir.");

    if (previa) {
      setErro("Esta é a prévia: a confirmação começa a valer no convite publicado.");
      return;
    }

    setEnviando(true);
    setErro("");
    try {
      const resposta = await fetch("/api/rsvp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: evento.slug,
          nome,
          telefone,
          vai,
          mensagem,
          acompanhantes: { quantidade: vai ? acompanhantes : 0, nomes },
        }),
      });
      const dados = (await resposta.json().catch(() => ({}))) as { erro?: string };
      if (!resposta.ok) throw new Error(dados.erro || "Não foi possível confirmar agora.");
      setPronto(true);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível confirmar agora.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      <button type="button" className={s.botao} onClick={() => setAberto(true)}>
        <IconeCheck />
        <span>{pronto ? "Presença confirmada" : "Confirmar presença"}</span>
      </button>

      {aberto && (
        <div
          className={`${s.modalFundo} ${s.modalFundoCentro}`}
          onClick={fechar}
          role="presentation"
        >
          <div
            className={`${s.modal} ${s.modalFolha}`}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Confirmar presença"
          >
            {pronto ? (
              <>
                <h3>Confirmação recebida</h3>
                <p className={s.textoModal}>
                  {vai
                    ? `${evento.nomesAnfitrioes} já sabe que você vem. Até lá!`
                    : `${evento.nomesAnfitrioes} vai sentir sua falta. Obrigado por avisar.`}
                </p>
                <button className={`${s.botao} ${s.cheio} ${s.botaoFim}`} onClick={fechar}>
                  <span>Voltar ao convite</span>
                </button>
              </>
            ) : (
              <>
                <h3>Confirmar presença</h3>
                <p className={s.textoModal}>
                  Avise {evento.nomesAnfitrioes} se você vai poder ir.
                  {evento.rsvp.prazo ? ` Confirme até ${evento.rsvp.prazo}.` : ""}
                </p>

                <label htmlFor="rsvp-nome">Seu nome</label>
                <input
                  id="rsvp-nome"
                  value={nome}
                  placeholder="Ex: Maria Souza"
                  onChange={(e) => setNome(e.target.value)}
                />

                <label htmlFor="rsvp-telefone">Seu WhatsApp</label>
                <input
                  id="rsvp-telefone"
                  inputMode="numeric"
                  value={telefone}
                  placeholder="(88) 99640-6673"
                  onChange={(e) => setTelefone(e.target.value)}
                />

                <label>Você vai?</label>
                <div className={s.escolhaDupla}>
                  <button
                    type="button"
                    className={`${s.botaoModal} ${vai === true ? s.botaoModalAtivo : ""}`}
                    aria-pressed={vai === true}
                    onClick={() => setVai(true)}
                  >
                    Sim, vou
                  </button>
                  <button
                    type="button"
                    className={`${s.botaoModal} ${vai === false ? s.botaoModalAtivo : ""}`}
                    aria-pressed={vai === false}
                    onClick={() => setVai(false)}
                  >
                    Não vou poder
                  </button>
                </div>

                {vai && (
                  <>
                    <label htmlFor="rsvp-acompanhantes">Quantas pessoas vêm com você</label>
                    <input
                      id="rsvp-acompanhantes"
                      inputMode="numeric"
                      value={quantidade}
                      onChange={(e) =>
                        setQuantidade(e.target.value.replace(/\D/g, "").slice(0, 2))
                      }
                    />

                    {acompanhantes > 0 && (
                      <>
                        <label htmlFor="rsvp-nomes">Nome delas (opcional)</label>
                        <textarea
                          id="rsvp-nomes"
                          rows={Math.min(4, acompanhantes)}
                          value={nomes}
                          placeholder="Um nome por linha"
                          onChange={(e) => setNomes(e.target.value)}
                        />
                      </>
                    )}
                  </>
                )}

                <label htmlFor="rsvp-mensagem">Recado (opcional)</label>
                <textarea
                  id="rsvp-mensagem"
                  rows={3}
                  maxLength={300}
                  value={mensagem}
                  onChange={(e) => setMensagem(e.target.value)}
                />

                {erro && <p className={s.erro}>{erro}</p>}

                <button
                  className={`${s.botao} ${s.cheio} ${s.botaoFim}`}
                  onClick={enviar}
                  disabled={enviando}
                >
                  <span>{enviando ? "Enviando..." : "Enviar confirmação"}</span>
                </button>

                <button className={s.cancelar} onClick={fechar} disabled={enviando}>
                  Cancelar
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}

"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useState } from "react";
import { IconePresente } from "@/components/Icones";
import { brl, valorComAcrescimo } from "@/lib/formato";
import type { PresenteView } from "@/lib/tipos";
import type { PropsListaPresentes } from "../tipos";
import "./fontes";
import s from "./tema.module.css";

const LIVRE = "__livre__";

export default function ListaPresentes({ evento, presentes }: PropsListaPresentes) {
  const [escolhido, setEscolhido] = useState<PresenteView | null>(null);
  const [nome, setNome] = useState("");
  const [recado, setRecado] = useState("");
  const [valorLivre, setValorLivre] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");

  const ehLivre = escolhido?.id === LIVRE;
  const valorBase = ehLivre ? Number(valorLivre.replace(",", ".")) || 0 : escolhido?.valor ?? 0;

  function abrir(p: PresenteView) {
    setEscolhido(p);
    setErro("");
  }

  async function pagar() {
    if (!escolhido) return;
    if (nome.trim().length < 2) return setErro("Informe seu nome.");
    if (ehLivre && valorBase < evento.valorLivre.minimo)
      return setErro(`Valor mínimo: ${brl(evento.valorLivre.minimo)}`);

    setCarregando(true);
    setErro("");
    try {
      const r = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: evento.slug,
          presenteId: escolhido.id,
          nome,
          recado,
          valorLivre: valorBase,
        }),
      });
      const d = await r.json();
      if (!r.ok || !d.url) throw new Error(d.erro || "Erro ao gerar pagamento");
      window.location.href = d.url;
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao gerar pagamento");
      setCarregando(false);
    }
  }

  return (
    <main className={s.convite}>
      <div className={s.topoLista}>
        <Link href={`/${evento.slug}`} className={s.voltar}>
          ← Voltar ao convite
        </Link>
        <h1 className={s.tituloLista}>Lista de Presentes</h1>
        <p className={`${s.caps} ${s.subtituloLista}`}>
          Escolha um presente para {evento.nomesAnfitrioes}.
          <br />
          Pagamento por Pix ou cartão.
        </p>
      </div>

      {presentes.length === 0 && !evento.valorLivre.ativo ? (
        <p className={`${s.caps} ${s.vazio}`}>A lista de presentes ainda está sendo preparada.</p>
      ) : (
        <div className={s.grade}>
          {presentes.map((p) => (
            <div className={s.card} key={p.id}>
              <div className={s.img}>
                {p.imagem ? <img src={p.imagem} alt={p.nome} /> : <IconePresente />}
              </div>
              <div className={s.info}>
                <div className={s.nome}>{p.nome}</div>
                <div className={s.valor}>{brl(p.valorExibido)}</div>
                <button onClick={() => abrir(p)}>Presentear</button>
              </div>
            </div>
          ))}

          {evento.valorLivre.ativo && (
            <div className={`${s.card} ${s.livre}`}>
              <div className={s.img}>
                <IconePresente />
              </div>
              <div className={s.info}>
                <div className={s.nome}>Valor livre</div>
                <div className={s.valor}>Você escolhe o valor</div>
                <button
                  onClick={() =>
                    abrir({
                      id: LIVRE,
                      nome: "Presente com valor livre",
                      valor: 0,
                      valorExibido: 0,
                      imagem: "",
                      cotas: null,
                    })
                  }
                >
                  Presentear
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {escolhido && (
        <div className={s.modalFundo} onClick={() => !carregando && setEscolhido(null)}>
          <div className={s.modal} onClick={(e) => e.stopPropagation()}>
            <h3>{escolhido.nome}</h3>
            {ehLivre ? (
              <>
                <label>Valor (R$)</label>
                <input
                  inputMode="decimal"
                  placeholder={`Mínimo ${evento.valorLivre.minimo}`}
                  value={valorLivre}
                  onChange={(e) => setValorLivre(e.target.value)}
                />
              </>
            ) : (
              <div className={s.valorModal}>
                {brl(valorComAcrescimo(valorBase, evento.acrescimoPercentual))}
              </div>
            )}

            <label>Seu nome</label>
            <input
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex: Maria e família"
            />

            <label>Recado para {evento.nomesAnfitrioes} (opcional)</label>
            <textarea
              rows={3}
              value={recado}
              maxLength={240}
              onChange={(e) => setRecado(e.target.value)}
            />

            <div className={s.metodos}>
              <b>Pix</b>
              <b>Cartão de crédito</b>
            </div>

            <button
              className={`${s.botao} ${s.cheio}`}
              style={{ marginTop: 14 }}
              onClick={pagar}
              disabled={carregando}
            >
              <span>{carregando ? "Gerando pagamento..." : "Ir para o pagamento"}</span>
            </button>
            {erro && <p className={s.erro}>{erro}</p>}
            <button className={s.cancelar} onClick={() => setEscolhido(null)} disabled={carregando}>
              Cancelar
            </button>
          </div>
        </div>
      )}
    </main>
  );
}

"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useState } from "react";
import { IconePresente } from "@/components/Icones";
import { brl, evento, valorComAcrescimo, type Presente } from "@/config/evento";

const LIVRE = "__livre__";

export default function Presentes() {
  const [escolhido, setEscolhido] = useState<Presente | null>(null);
  const [nome, setNome] = useState("");
  const [recado, setRecado] = useState("");
  const [valorLivre, setValorLivre] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");

  const ehLivre = escolhido?.id === LIVRE;
  const valorBase = ehLivre ? Number(valorLivre.replace(",", ".")) || 0 : escolhido?.valor ?? 0;

  function abrir(p: Presente) {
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
        body: JSON.stringify({ presenteId: escolhido.id, nome, recado, valorLivre: valorBase }),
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
    <main className="convite">
      <div className="topo-lista">
        <Link href="/" className="voltar">← Voltar ao convite</Link>
        <h1 className="nomes" style={{ fontSize: 58 }}>Lista de Presentes</h1>
        <p className="caps" style={{ fontSize: 14, marginTop: 10 }}>
          Escolha um presente para {evento.noiva} e {evento.noivo}.<br />
          Pagamento por Pix ou cartão.
        </p>
      </div>

      <div className="grade">
        {evento.presentes.map((p) => (
          <div className="card" key={p.id}>
            <div className="img">{p.imagem ? <img src={p.imagem} alt={p.nome} /> : <IconePresente />}</div>
            <div className="info">
              <div className="nome">{p.nome}</div>
              <div className="valor">{brl(valorComAcrescimo(p.valor))}</div>
              <button onClick={() => abrir(p)}>Presentear</button>
            </div>
          </div>
        ))}
        {evento.valorLivre.ativo && (
          <div className="card livre">
            <div className="img"><IconePresente /></div>
            <div className="info">
              <div className="nome">Valor livre</div>
              <div className="valor" style={{ fontSize: 14, fontWeight: 400 }}>Você escolhe o valor</div>
              <button onClick={() => abrir({ id: LIVRE, nome: "Presente com valor livre", valor: 0 })}>Presentear</button>
            </div>
          </div>
        )}
      </div>

      {escolhido && (
        <div className="modal-fundo" onClick={() => !carregando && setEscolhido(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>{escolhido.nome}</h3>
            {ehLivre ? (
              <>
                <label>Valor (R$)</label>
                <input inputMode="decimal" placeholder={`Mínimo ${evento.valorLivre.minimo}`} value={valorLivre} onChange={(e) => setValorLivre(e.target.value)} />
              </>
            ) : (
              <div className="valor-modal">{brl(valorComAcrescimo(valorBase))}</div>
            )}

            <label>Seu nome</label>
            <input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex: Maria e família" />

            <label>Recado para os noivos (opcional)</label>
            <textarea rows={3} value={recado} maxLength={240} onChange={(e) => setRecado(e.target.value)} />

            <div className="metodos"><b>Pix</b><b>Cartão de crédito</b></div>

            <button className="botao cheio" style={{ marginTop: 14 }} onClick={pagar} disabled={carregando}>
              {carregando ? "Gerando pagamento..." : "Ir para o pagamento"}
            </button>
            {erro && <p className="erro">{erro}</p>}
            <button className="cancelar" onClick={() => setEscolhido(null)} disabled={carregando}>Cancelar</button>
          </div>
        </div>
      )}
    </main>
  );
}

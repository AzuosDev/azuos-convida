"use client";
/* eslint-disable @next/next/no-img-element */
// Lista de presentes, comum a todos os temas (cores e fontes vêm do tema).
//
// O convidado passa por três telas dentro do mesmo modal:
//   1. dados   — nome, recado e (no valor livre) quanto quer dar
//   2. método  — Pix e/ou cartão, só o que o anfitrião ativou
//   3. pagar   — QR + copia e cola do Pix, ou a tela do provedor do cartão
//
// O "cartão" é o link de pagamento do anfitrião ou o Checkout Pro da conta
// Mercado Pago dele (que aceita cartão e Pix e confirma o presente sozinho).
//
// Nenhum valor é decidido aqui: ao escolher o método, /api/presentear resolve
// o preço no banco, registra o presente e devolve o Pix já montado.
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";
import { IconePresente } from "@/components/Icones";
import { brl, valorComAcrescimo } from "@/lib/formato";
import { linkWhatsapp } from "@/lib/telefone";
import type { PresenteView } from "@/lib/tipos";
import type { DefinicaoTema, PropsListaPresentes } from "../tipos";
import { variaveisDoTema } from "./estilo";
import "./fontes";
import s from "./tema.module.css";

const LIVRE = "__livre__";

type Metodo = "pix" | "cartao";

type Resposta = {
  id: string;
  txid: string;
  valor: number;
  metodo: Metodo;
  presenteNome: string;
  pix?: string;
  nomeRecebedor?: string;
  modoCartao?: "nenhum" | "link" | "mercadopago";
  cartao?: { url: string; valorAberto: boolean };
};

const PRESENTE_LIVRE: PresenteView = {
  id: LIVRE,
  nome: "Presente com valor livre",
  valor: 0,
  valorExibido: 0,
  imagem: "",
  cotas: null,
  cotasRestantes: null,
  esgotado: false,
};

export default function ListaPresentes({
  evento,
  presentes,
  tema,
}: PropsListaPresentes & { tema: DefinicaoTema }) {
  const [escolhido, setEscolhido] = useState<PresenteView | null>(null);
  const [nome, setNome] = useState("");
  const [recado, setRecado] = useState("");
  const [valorLivre, setValorLivre] = useState("");
  const [pedido, setPedido] = useState<Resposta | null>(null);
  const [carregando, setCarregando] = useState<Metodo | null>(null);
  const [erro, setErro] = useState("");
  const [copiado, setCopiado] = useState(false);

  const { pixAtivo, cartao } = evento.recebimento;
  const semRecebimento = !pixAtivo && !cartao.ativo;
  // No Mercado Pago a mesma tela aceita cartão e Pix, e o presente é
  // confirmado na hora — vale dizer isso ao convidado.
  const peloMercadoPago = cartao.ativo && cartao.modo === "mercadopago";

  const ehLivre = escolhido?.id === LIVRE;
  const valorDigitado = Number(valorLivre.replace(",", ".")) || 0;
  // O que o convidado paga: `valorExibido` já traz o acréscimo do evento, e no
  // valor livre o acréscimo entra aqui — igual ao que o servidor recalcula.
  const valorBase = ehLivre
    ? valorComAcrescimo(valorDigitado, evento.acrescimoPercentual)
    : (escolhido?.valorExibido ?? 0);
  const valorNoCartao =
    cartao.repassarTaxa && cartao.taxaPercentual
      ? Math.round(valorBase * (1 + cartao.taxaPercentual / 100) * 100) / 100
      : valorBase;

  function abrir(presente: PresenteView) {
    setEscolhido(presente);
    setPedido(null);
    setErro("");
    setCopiado(false);
  }

  function fechar() {
    setEscolhido(null);
    setPedido(null);
    setErro("");
  }

  /** Registra o presente e traz o Pix (ou o link do cartão) pronto. */
  async function escolherMetodo(metodo: Metodo) {
    if (!escolhido) return;
    if (nome.trim().length < 2) return setErro("Informe seu nome.");
    if (ehLivre && valorDigitado < evento.valorLivre.minimo)
      return setErro(`O valor mínimo é ${brl(evento.valorLivre.minimo)}.`);

    setCarregando(metodo);
    setErro("");
    try {
      const resposta = await fetch("/api/presentear", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: evento.slug,
          presenteId: escolhido.id,
          nome,
          recado,
          metodo,
          valorLivre: valorDigitado,
        }),
      });
      const dados = (await resposta.json().catch(() => ({}))) as Resposta & { erro?: string };
      if (!resposta.ok) throw new Error(dados.erro || "Não foi possível registrar o presente.");
      setPedido(dados);
      if (metodo === "cartao" && dados.cartao?.url)
        window.open(dados.cartao.url, "_blank", "noopener");
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível registrar o presente.");
    } finally {
      setCarregando(null);
    }
  }

  async function copiarPix() {
    if (!pedido?.pix) return;
    try {
      await navigator.clipboard.writeText(pedido.pix);
    } catch {
      return; // sem permissão: o código continua selecionável na tela
    }
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2500);
  }

  const zap = pedido
    ? linkWhatsapp(
        evento.whatsappAnfitriao,
        [
          `Oi! Acabei de dar um presente pelo convite 🎁`,
          `Presente: ${pedido.presenteNome}`,
          `Valor: ${brl(pedido.valor)}`,
          `De: ${nome.trim()}`,
          recado.trim() ? `Recado: ${recado.trim()}` : "",
          `Código: ${pedido.txid}`,
        ]
          .filter(Boolean)
          .join("\n"),
      )
    : "";

  return (
    <main className={s.convite} style={variaveisDoTema(tema)}>
      <div className={s.topoLista}>
        <Link href={`/${evento.slug}`} className={s.voltar}>
          ← Voltar ao convite
        </Link>
        <h1 className={`${s.tituloLista} ${tema.estiloNome === "caixa" ? s.tituloListaCaixa : ""}`}>
          Lista de Presentes
        </h1>
        <p className={`${s.caps} ${s.subtituloLista}`}>
          Escolha um presente para {evento.nomesAnfitrioes}.
          <br />
          {semRecebimento
            ? "Em breve você poderá presentear por aqui."
            : pixAtivo || peloMercadoPago
              ? cartao.ativo
                ? "Pagamento por Pix ou cartão."
                : "Pagamento por Pix."
              : "Pagamento por cartão."}
        </p>
      </div>

      {presentes.length === 0 && !evento.valorLivre.ativo ? (
        <p className={`${s.caps} ${s.vazio}`}>A lista de presentes ainda está sendo preparada.</p>
      ) : (
        <div className={s.grade}>
          {presentes.map((p) => (
            <div className={`${s.card} ${p.esgotado ? s.cardEsgotado : ""}`} key={p.id}>
              <div className={s.img}>
                {p.imagem ? <img src={p.imagem} alt={p.nome} /> : <IconePresente />}
              </div>
              <div className={s.info}>
                <div className={s.nome}>{p.nome}</div>
                <div className={s.valor}>{brl(p.valorExibido)}</div>
                {p.cotasRestantes !== null && !p.esgotado && (
                  <div className={s.cotas}>
                    {p.cotasRestantes === 1
                      ? "última cota"
                      : `${p.cotasRestantes} cotas disponíveis`}
                  </div>
                )}
                {p.esgotado ? (
                  <span className={s.esgotado}>Presenteado</span>
                ) : (
                  <button onClick={() => abrir(p)} disabled={semRecebimento}>
                    Presentear
                  </button>
                )}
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
                <button onClick={() => abrir(PRESENTE_LIVRE)} disabled={semRecebimento}>
                  Presentear
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {escolhido && (
        <div className={s.modalFundo} onClick={() => !carregando && fechar()}>
          <div className={s.modal} onClick={(e) => e.stopPropagation()}>
            {/* ---------------------------- Pix pronto ---------------------------- */}
            {pedido?.metodo === "pix" ? (
              <>
                <h3>Pague com Pix</h3>
                <p className={s.textoModal}>
                  Abra o app do banco, escaneie o QR code ou cole o código. Confira o nome de quem
                  recebe antes de confirmar.
                </p>

                {pedido.pix ? (
                  <div className={s.qr}>
                    <QRCodeSVG
                      value={pedido.pix}
                      size={196}
                      fgColor="#1d1d1d"
                      bgColor="#ffffff"
                      level="M"
                    />
                  </div>
                ) : (
                  <p className={s.erro}>O Pix deste convite não está disponível agora.</p>
                )}

                <div className={s.resumo}>
                  <div className={s.resumoLinha}>
                    <span>Valor</span>
                    <b>{brl(pedido.valor)}</b>
                  </div>
                  <div className={s.resumoLinha}>
                    <span>Recebedor</span>
                    <b>{pedido.nomeRecebedor}</b>
                  </div>
                  <div className={s.resumoLinha}>
                    <span>Código</span>
                    <b>{pedido.txid}</b>
                  </div>
                </div>

                {pedido.pix && (
                  <>
                    <code className={s.copiaCola}>{pedido.pix}</code>
                    <button className={s.botaoModal} onClick={copiarPix}>
                      {copiado ? "Copiado!" : "Copiar Pix copia e cola"}
                    </button>
                  </>
                )}

                <a
                  className={`${s.botao} ${s.cheio} ${s.botaoFim}`}
                  href={`/${evento.slug}/obrigado?p=${pedido.id}`}
                >
                  <span>Já fiz o Pix</span>
                </a>

                {zap && (
                  <a className={s.botaoModal} href={zap} target="_blank" rel="noopener">
                    Avisar {evento.nomesAnfitrioes} no WhatsApp
                  </a>
                )}

                <button className={s.cancelar} onClick={fechar}>
                  Fechar
                </button>
              </>
            ) : pedido?.metodo === "cartao" ? (
              /* --------------------------- cartão aberto -------------------------- */
              <>
                <h3>{pedido.modoCartao === "mercadopago" ? "Pagamento" : "Pagamento no cartão"}</h3>
                <p className={s.textoModal}>
                  {pedido.modoCartao === "mercadopago"
                    ? "A tela do Mercado Pago abriu em outra aba. Pague por cartão ou Pix por lá — o valor já vai preenchido e o presente é confirmado automaticamente."
                    : pedido.cartao?.valorAberto
                      ? "A página de pagamento abriu em outra aba. Digite o valor abaixo na tela do pagamento."
                      : "A página de pagamento abriu em outra aba."}
                </p>

                <div className={s.valorModal}>{brl(pedido.valor)}</div>

                <div className={s.resumo}>
                  <div className={s.resumoLinha}>
                    <span>Presente</span>
                    <b>{pedido.presenteNome}</b>
                  </div>
                  <div className={s.resumoLinha}>
                    <span>Código</span>
                    <b>{pedido.txid}</b>
                  </div>
                </div>

                {pedido.cartao?.url && (
                  <a
                    className={s.botaoModal}
                    href={pedido.cartao.url}
                    target="_blank"
                    rel="noopener"
                  >
                    Abrir a página de pagamento de novo
                  </a>
                )}

                <a
                  className={`${s.botao} ${s.cheio} ${s.botaoFim}`}
                  href={`/${evento.slug}/obrigado?p=${pedido.id}`}
                >
                  <span>
                    {pedido.modoCartao === "mercadopago" ? "Ver meu presente" : "Já paguei"}
                  </span>
                </a>

                {zap && (
                  <a className={s.botaoModal} href={zap} target="_blank" rel="noopener">
                    Avisar {evento.nomesAnfitrioes} no WhatsApp
                  </a>
                )}

                <button className={s.cancelar} onClick={fechar}>
                  Fechar
                </button>
              </>
            ) : (
              /* ------------------------- dados do convidado ----------------------- */
              <>
                <h3>{escolhido.nome}</h3>

                {ehLivre ? (
                  <>
                    <label htmlFor="valor-livre">Valor (R$)</label>
                    <input
                      id="valor-livre"
                      inputMode="decimal"
                      placeholder={`Mínimo ${evento.valorLivre.minimo}`}
                      value={valorLivre}
                      onChange={(e) => setValorLivre(e.target.value)}
                    />
                  </>
                ) : (
                  <div className={s.valorModal}>{brl(escolhido.valorExibido)}</div>
                )}

                <label htmlFor="convidado-nome">Seu nome</label>
                <input
                  id="convidado-nome"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Ex: Maria e família"
                />

                <label htmlFor="convidado-recado">
                  Recado para {evento.nomesAnfitrioes} (opcional)
                </label>
                <textarea
                  id="convidado-recado"
                  rows={3}
                  value={recado}
                  maxLength={240}
                  onChange={(e) => setRecado(e.target.value)}
                />

                <p className={`${s.caps} ${s.menor} ${s.rotuloMetodo}`}>Como você quer pagar</p>

                {pixAtivo && (
                  <button
                    className={`${s.botao} ${s.cheio} ${s.botaoFim}`}
                    onClick={() => escolherMetodo("pix")}
                    disabled={carregando !== null}
                  >
                    <span>{carregando === "pix" ? "Gerando o Pix..." : "Pagar com Pix"}</span>
                  </button>
                )}

                {cartao.ativo && (
                  <button
                    className={`${s.botao} ${s.botaoFim}`}
                    onClick={() => escolherMetodo("cartao")}
                    disabled={carregando !== null}
                  >
                    <span>
                      {carregando === "cartao"
                        ? "Abrindo..."
                        : peloMercadoPago
                          ? pixAtivo
                            ? "Pagar com cartão"
                            : "Pagar com cartão ou Pix"
                          : cartao.repassarTaxa && cartao.taxaPercentual && valorBase > 0
                            ? `Pagar com cartão — ${brl(valorNoCartao)}`
                            : "Pagar com cartão"}
                    </span>
                  </button>
                )}

                {cartao.ativo && cartao.repassarTaxa && cartao.taxaPercentual > 0 && (
                  <p className={s.notaTaxa}>
                    No cartão há {cartao.taxaPercentual}% de acréscimo da operadora. No Pix, não.
                  </p>
                )}

                {peloMercadoPago && (
                  <p className={s.notaTaxa}>
                    O pagamento acontece no ambiente do Mercado Pago e cai direto na conta de{" "}
                    {evento.nomesAnfitrioes}.
                  </p>
                )}

                {semRecebimento && (
                  <p className={s.erro}>
                    {evento.nomesAnfitrioes} ainda não configurou como receber os presentes.
                  </p>
                )}

                {erro && <p className={s.erro}>{erro}</p>}

                <button className={s.cancelar} onClick={fechar} disabled={carregando !== null}>
                  Cancelar
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </main>
  );
}

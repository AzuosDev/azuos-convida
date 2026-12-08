"use client";
// Publicação do convite, pelo anfitrião.
//
// Três estados, nesta ordem:
//   rascunho              -> resumo do que vai ser cobrado + "Publicar convite"
//   aguardando_pagamento  -> Pix da Azuos (QR + copia e cola) e comprovante no zap
//   publicado / expirado  -> o link está no ar (ou saiu), com a validade
//
// Nada de valor sai daqui: o preço mostrado vem do servidor e é recalculado lá
// a cada pedido. O texto do WhatsApp também chega pronto da API. `valor` null é
// preço que a Azuos ainda não definiu — a tela escreve isso e não deixa pedir.
import { QRCodeSVG } from "qrcode.react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Icone from "@/components/plataforma/Icone";
import { mensagemErro, pedirJson } from "@/lib/clienteApi";
import { telefoneExibicao } from "@/lib/telefone";
import s from "./painel.module.css";

type StatusTela = "rascunho" | "aguardando_pagamento" | "publicado" | "expirado";

type Resposta = {
  status?: string;
  codigoPedido?: string;
  valor?: number;
  plano?: string;
  pix?: string;
  mensagem?: string;
};

export default function PainelPublicacao(props: {
  eventoId: string;
  titulo: string;
  rotuloTipo: string;
  url: string;
  status: StatusTela;
  planoNome: string;
  planoResumo: string;
  /** Preço da publicação. 0 = grátis; null = a Azuos ainda não definiu. */
  valor: number | null;
  codigoPedido: string;
  pix: string;
  mensagem: string;
  telefone: string;
  whatsappAzuos: string;
  prazoHoras: number;
  pendencias: string[];
  validade: string;
  diasAposEvento: number;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<StatusTela>(props.status);
  const [codigo, setCodigo] = useState(props.codigoPedido);
  const [pix, setPix] = useState(props.pix);
  const [mensagem, setMensagem] = useState(props.mensagem);
  const [valor, setValor] = useState(props.valor);
  const [plano, setPlano] = useState(props.planoNome);
  const [telefone, setTelefone] = useState(telefoneExibicao(props.telefone));
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [copiado, setCopiado] = useState(false);

  const semPreco = valor === null;
  const preco = semPreco
    ? "a definir"
    : valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const linkCurto = props.url.replace(/^https?:\/\//, "");
  const zapAzuos = props.whatsappAzuos
    ? `https://wa.me/${props.whatsappAzuos}${mensagem ? `?text=${encodeURIComponent(mensagem)}` : ""}`
    : "";

  async function chamar(acao: "solicitar" | "cancelar") {
    setOcupado(true);
    setErro("");
    try {
      const dados = await pedirJson<Resposta>(
        `/api/painel/eventos/${props.eventoId}/publicacao`,
        "POST",
        acao === "solicitar" ? { acao, telefone } : { acao }
      );
      if (acao === "cancelar") {
        setStatus("rascunho");
        setCodigo("");
        setPix("");
        setMensagem("");
      } else {
        setStatus((dados.status as StatusTela) ?? "aguardando_pagamento");
        setCodigo(dados.codigoPedido ?? "");
        setPix(dados.pix ?? "");
        setMensagem(dados.mensagem ?? "");
        if (typeof dados.valor === "number") setValor(dados.valor);
        if (dados.plano) setPlano(dados.plano);
      }
      router.refresh();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  }

  async function copiarPix() {
    try {
      await navigator.clipboard.writeText(pix);
    } catch {
      return; // sem permissão: o código fica selecionável na tela
    }
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2500);
  }

  /* ------------------------------ já publicado ---------------------------- */
  if (status === "publicado" || status === "expirado") {
    return (
      <div className={s.campos}>
        {status === "publicado" ? (
          <p className={s.sucesso}>
            <b>Convite no ar!</b> Já pode mandar o link para os convidados.
          </p>
        ) : (
          <p className={s.aviso}>
            Este convite saiu do ar: a validade terminou
            {props.validade ? ` em ${props.validade}` : ""}. Fale com a Azuos no WhatsApp para
            estender.
          </p>
        )}

        <div className={s.caixaLink}>
          <Icone nome="link" />
          <code>{linkCurto}</code>
          <a
            className={`${s.botao} ${s.secundario} ${s.pequeno}`}
            href={props.url}
            target="_blank"
            rel="noopener"
          >
            Abrir
          </a>
        </div>

        {status === "publicado" && props.validade && (
          <p className={s.ajuda}>
            O convite fica no ar até <b>{props.validade}</b> ({props.diasAposEvento} dias depois da
            festa).
          </p>
        )}

        <a className={`${s.botao} ${s.secundario}`} href={`/painel/eventos/${props.eventoId}?aba=compartilhar`}>
          <Icone nome="compartilhar" />
          Ir para Compartilhar
        </a>
      </div>
    );
  }

  /* --------------------------- aguardando pagamento ----------------------- */
  if (status === "aguardando_pagamento") {
    return (
      <div className={s.campos}>
        <div className={s.notaRoxa}>
          <b>Pedido {codigo}</b> — {plano}, {preco}. Pague no Pix abaixo e mande o comprovante no
          WhatsApp. Publicamos em até {props.prazoHoras} horas após a confirmação do pagamento.
        </div>

        {pix ? (
          <>
            <div className={s.qr}>
              <QRCodeSVG value={pix} size={210} fgColor="#160e26" bgColor="#ffffff" level="M" />
            </div>
            <div className={s.campo}>
              <span className={s.rotulo}>Pix copia e cola</span>
              <code className={s.link}>{pix}</code>
              <button type="button" className={`${s.botao} ${s.secundario}`} onClick={copiarPix}>
                <Icone nome="copiar" />
                {copiado ? "Copiado!" : "Copiar código Pix"}
              </button>
            </div>
          </>
        ) : (
          <p className={s.aviso}>
            O Pix da Azuos ainda não está configurado. Mande o comprovante ou chame a equipe no
            WhatsApp com o código <b>{codigo}</b> para combinar o pagamento.
          </p>
        )}

        {zapAzuos ? (
          <a className={`${s.botao} ${s.zap}`} href={zapAzuos} target="_blank" rel="noopener">
            <Icone nome="zap" />
            Enviar comprovante no WhatsApp
          </a>
        ) : (
          <p className={s.aviso}>WhatsApp da Azuos não configurado. Fale com o suporte.</p>
        )}

        <hr className={s.separa} />

        <p className={s.ajuda}>
          Enquanto o pedido está aberto, o convite fica travado para edição. Pode cancelar e voltar
          a editar quando quiser — o código do pedido é refeito na próxima vez.
        </p>

        <button
          type="button"
          className={`${s.botao} ${s.fantasma}`}
          disabled={ocupado}
          onClick={() => {
            if (confirm("Cancelar o pedido de publicação e voltar a editar?")) chamar("cancelar");
          }}
        >
          {ocupado ? "Um instante..." : "Cancelar pedido e voltar a editar"}
        </button>

        {erro && (
          <p className={s.erro} role="alert">
            {erro}
          </p>
        )}
      </div>
    );
  }

  /* -------------------------------- rascunho ------------------------------ */
  const travado = props.pendencias.length > 0 || semPreco;

  return (
    <div className={s.campos}>
      <div className={s.cartao}>
        <p className={s.secaoTitulo}>O que você vai publicar</p>
        <div className={s.totalLinha}>
          <span>Festa</span>
          <b>
            {props.titulo} · {props.rotuloTipo}
          </b>
        </div>
        <div className={s.totalLinha}>
          <span>Endereço</span>
          <b>{linkCurto}</b>
        </div>
        <div className={s.totalLinha}>
          <span>Plano</span>
          <b>{plano}</b>
        </div>
        <div className={s.totalLinha}>
          <span>Valor</span>
          <b className={s.valor}>{semPreco ? "A definir" : valor > 0 ? preco : "Grátis"}</b>
        </div>
        <p className={s.ajuda}>{props.planoResumo}</p>
      </div>

      {props.pendencias.length > 0 && (
        <p className={s.aviso}>
          Antes de publicar, preencha: {props.pendencias.join(", ")}.{" "}
          <a href={`/painel/eventos/${props.eventoId}`} className={s.textual}>
            Abrir o editor da festa
          </a>
        </p>
      )}

      {semPreco && (
        <p className={s.aviso}>
          O preço para publicar uma festa deste plano ainda não foi definido. Fale com a Azuos no
          WhatsApp: a gente combina o valor e publica o seu convite.
        </p>
      )}

      {valor !== null && valor > 0 && (
        <div className={s.campo}>
          <label htmlFor="telefone">Seu WhatsApp (é por aqui que a gente te responde)</label>
          <input
            id="telefone"
            name="telefone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="(88) 99640-6673"
            value={telefone}
            onChange={(e) => setTelefone(e.target.value)}
          />
        </div>
      )}

      <button
        type="button"
        className={s.botao}
        disabled={ocupado || travado}
        onClick={() => chamar("solicitar")}
      >
        <Icone nome="raio" />
        {ocupado
          ? "Um instante..."
          : valor !== null && valor > 0
            ? `Publicar convite — ${preco}`
            : "Publicar convite"}
      </button>

      {valor !== null && valor > 0 && (
        <p className={s.ajuda}>
          Pagamento único por festa, no Pix. Publicamos em até {props.prazoHoras} horas após a
          confirmação, e o convite fica no ar até {props.diasAposEvento} dias depois da data da
          festa.
        </p>
      )}

      {erro && (
        <p className={s.erro} role="alert">
          {erro}
        </p>
      )}
    </div>
  );
}

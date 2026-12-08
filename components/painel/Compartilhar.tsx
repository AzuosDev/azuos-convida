"use client";
// Aba Compartilhar: link do convite, copiar, enviar no WhatsApp e QR code.
import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";
import s from "./painel.module.css";

export default function Compartilhar({
  url,
  publicado,
  nomes,
}: {
  url: string;
  publicado: boolean;
  nomes: string;
}) {
  const [copiado, setCopiado] = useState(false);

  const mensagem = `Você está convidado! ${nomes ? `Convite de ${nomes}: ` : ""}${url}`;

  async function copiar() {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Navegadores sem permissão de área de transferência: o link fica selecionável.
      return;
    }
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2500);
  }

  return (
    <div className={s.campos}>
      {!publicado && (
        <p className={s.aviso}>
          Este convite ainda é um rascunho: quem abrir o link vê a página de "não encontrado".
          Publique na aba Dados para liberar o acesso.
        </p>
      )}

      <a className={s.link} href={url} target="_blank" rel="noopener">
        {url}
      </a>

      <div className={s.acoes}>
        <button type="button" className={s.botao} onClick={copiar}>
          <span>{copiado ? "Link copiado!" : "Copiar link"}</span>
        </button>

        <a
          className={`${s.botao} ${s.secundario}`}
          href={`https://wa.me/?text=${encodeURIComponent(mensagem)}`}
          target="_blank"
          rel="noopener"
        >
          <span>Enviar no WhatsApp</span>
        </a>
      </div>

      <div>
        <p className={s.caps}>QR code do convite</p>
        <div className={s.qr}>
          <QRCodeSVG value={url} size={190} fgColor="#1d1d1d" bgColor="#ffffff" level="M" />
        </div>
        <p className={s.ajuda}>
          Dê um print ou tire uma foto da tela para imprimir em lembrancinhas e placas.
        </p>
      </div>
    </div>
  );
}

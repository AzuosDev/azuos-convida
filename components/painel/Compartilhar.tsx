"use client";
// Seção Compartilhar: o link do convite, copiar, mandar no WhatsApp, o QR code e
// o convite em arquivo (PNG/PDF).
import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";
import Icone from "@/components/plataforma/Icone";
import BaixarConvite from "./BaixarConvite";
import s from "./painel.module.css";

export default function Compartilhar({
  eventoId,
  url,
  publicado,
  nomes,
  slug,
}: {
  eventoId: string;
  url: string;
  publicado: boolean;
  nomes: string;
  slug: string;
}) {
  const [copiado, setCopiado] = useState(false);

  const mensagem = `Você está convidado! ${nomes ? `Convite de ${nomes}: ` : ""}${url}`;
  const curto = url.replace(/^https?:\/\//, "");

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
          Este convite ainda não foi publicado: quem abrir o link vê um aviso, sem ver a festa.{" "}
          <a className={s.textual} href={`/painel/eventos/${eventoId}/publicar`}>
            Publicar convite
          </a>
        </p>
      )}

      <div className={s.caixaLink}>
        <Icone nome="link" />
        <code>{curto}</code>
        <button
          type="button"
          className={`${s.botao} ${s.secundario} ${s.pequeno}`}
          onClick={copiar}
        >
          <Icone nome="copiar" />
          {copiado ? "Copiado!" : "Copiar"}
        </button>
      </div>

      <a
        className={`${s.botao} ${s.zap}`}
        href={`https://wa.me/?text=${encodeURIComponent(mensagem)}`}
        target="_blank"
        rel="noopener"
      >
        <Icone nome="zap" />
        Mandar no WhatsApp
      </a>

      <hr className={s.separa} />

      <div className={s.campos}>
        <div>
          <p className={s.secaoTitulo}>QR code do convite</p>
          <p className={s.ajuda}>
            Para imprimir no save the date, na placa da festa ou nas lembrancinhas. Quem apontar a
            câmera cai direto no convite.
          </p>
        </div>
        <div className={s.qr}>
          <QRCodeSVG value={url} size={190} fgColor="#160e26" bgColor="#ffffff" level="M" />
        </div>
      </div>

      <hr className={s.separa} />

      <BaixarConvite eventoId={eventoId} slug={slug} />
    </div>
  );
}

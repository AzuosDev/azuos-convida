"use client";
// Baixar o convite como arquivo: PNG para mandar no grupo, PDF para imprimir.
//
// Quem desenha é o próprio convite. Um iframe oculto de 480px carrega
// `/previa/<id>` — a mesma página da seção Prévia — e o que vira imagem é
// aquele DOM. Não existe uma segunda versão do layout para sair do lugar
// quando um tema mudar, e nada da plataforma entra no arquivo.
//
// No PDF os botões continuam clicáveis: o desenho é uma imagem, mas por cima
// dela vão as áreas de link, medidas no próprio convite.
//
// As duas bibliotecas pesadas entram por import() dentro do clique: quem nunca
// exporta não baixa nenhuma delas.
import { useRef, useState } from "react";
import Icone from "@/components/plataforma/Icone";
import s from "./painel.module.css";

/** A largura do convite no celular — é a medida com que ele foi desenhado. */
const LARGURA = 480;
const ESPERA = 25000;

type Formato = "png" | "pdf";

export default function BaixarConvite({ eventoId, slug }: { eventoId: string; slug: string }) {
  const quadro = useRef<HTMLIFrameElement>(null);
  const [gerando, setGerando] = useState<Formato | null>(null);
  const [erro, setErro] = useState("");

  async function gerar(formato: Formato) {
    if (gerando) return;
    setGerando(formato);
    setErro("");
    try {
      const documento = await abrirConvite(quadro.current, `/previa/${eventoId}`);
      const papel = documento.querySelector("main");
      if (!papel) throw new Error("O convite não terminou de carregar. Tente de novo.");

      const { toPng } = await import("html-to-image");
      const png = await toPng(papel, {
        pixelRatio: 2,
        backgroundColor: corDoPapel(documento),
        width: LARGURA,
        height: papel.scrollHeight,
      });

      const arquivo =
        formato === "png"
          ? await comoArquivo(png)
          : await paraPdf(png, papel.scrollHeight, areasClicaveis(papel, documento, slug));
      baixar(arquivo, `convite-${slug}.${formato}`);
    } catch (e) {
      setErro(
        e instanceof Error && e.message
          ? e.message
          : "Não foi possível gerar o arquivo do convite.",
      );
    } finally {
      setGerando(null);
    }
  }

  return (
    <div className={s.campos}>
      <div>
        <p className={s.secaoTitulo}>Convite em arquivo</p>
        <p className={s.ajuda}>
          O mesmo convite que está no ar, em imagem ou PDF, para mandar no grupo da família,
          imprimir ou guardar. No PDF os botões continuam clicáveis; na imagem eles são só
          desenho.
        </p>
      </div>

      {erro && <p className={s.erro}>{erro}</p>}

      <div className={s.acoesLinha}>
        <button
          type="button"
          className={`${s.botao} ${s.secundario}`}
          onClick={() => gerar("png")}
          disabled={gerando !== null}
        >
          <Icone nome="baixar" />
          {gerando === "png" ? "Gerando…" : "Imagem (PNG)"}
        </button>
        <button
          type="button"
          className={`${s.botao} ${s.secundario}`}
          onClick={() => gerar("pdf")}
          disabled={gerando !== null}
        >
          <Icone nome="baixar" />
          {gerando === "pdf" ? "Gerando…" : "PDF"}
        </button>
      </div>

      {/* Fora da vista, mas renderizado: iframe escondido com display:none não
          calcula layout, e o convite sairia sem altura nenhuma. */}
      <iframe
        ref={quadro}
        className={s.quadroExportar}
        title="Convite para exportação"
        tabIndex={-1}
        aria-hidden="true"
      />
    </div>
  );
}

/** Carrega o convite no iframe e só devolve quando o que entra na imagem já
 *  está na tela: fontes do tema, fotos e o CSS do papel. */
async function abrirConvite(iframe: HTMLIFrameElement | null, endereco: string) {
  if (!iframe) throw new Error("A prévia do convite não está pronta. Tente de novo.");

  await new Promise<void>((pronto, falhou) => {
    const relogio = setTimeout(
      () => falhou(new Error("O convite demorou demais para carregar. Tente de novo.")),
      ESPERA,
    );
    iframe.onload = () => {
      clearTimeout(relogio);
      pronto();
    };
    iframe.onerror = () => {
      clearTimeout(relogio);
      falhou(new Error("Não foi possível abrir o convite para exportar."));
    };
    // Recarrega sempre: assim o arquivo sai com o que foi salvo agora.
    iframe.src = `${endereco}?t=${Date.now()}`;
  });

  const documento = iframe.contentDocument;
  if (!documento) throw new Error("Não foi possível abrir o convite para exportar.");

  await documento.fonts?.ready;
  await espelharFotos(documento);
  return documento;
}

/** Foto de outro domínio é ponto cego do canvas: passa a vir pela nossa rota. */
async function espelharFotos(documento: Document) {
  const fotos = Array.from(documento.images);
  for (const foto of fotos) {
    const atual = foto.currentSrc || foto.src;
    if (!atual) continue;
    try {
      if (new URL(atual, documento.baseURI).origin === window.location.origin) continue;
    } catch {
      continue;
    }
    foto.src = `/api/painel/imagem?u=${encodeURIComponent(atual)}`;
  }
  // Foto que não carrega não trava a exportação: o convite sai sem ela.
  await Promise.all(
    fotos.map((foto) =>
      foto.complete && foto.naturalWidth
        ? Promise.resolve()
        : new Promise<void>((pronto) => {
            foto.onload = () => pronto();
            foto.onerror = () => pronto();
            setTimeout(pronto, ESPERA);
          }),
    ),
  );
}

function corDoPapel(documento: Document) {
  const papel = documento.querySelector("main");
  const cor = papel && documento.defaultView?.getComputedStyle(papel).backgroundColor;
  return cor && cor !== "rgba(0, 0, 0, 0)" ? cor : "#ffffff";
}

/** Onde cada botão está no desenho e para onde ele leva. Medida no convite
 *  aberto, em pixels a partir do canto de cima do papel — as mesmas unidades
 *  com que a imagem entra na página do PDF. */
type Area = { x: number; y: number; largura: number; altura: number; url: string };

function areasClicaveis(papel: HTMLElement, documento: Document, slug: string): Area[] {
  const papelRect = papel.getBoundingClientRect();
  const areas: Area[] = [];

  function anotar(elemento: Element, url: string) {
    const r = elemento.getBoundingClientRect();
    if (!r.width || !r.height) return;
    areas.push({
      x: r.left - papelRect.left,
      y: r.top - papelRect.top,
      largura: r.width,
      altura: r.height,
      url,
    });
  }

  for (const link of Array.from(papel.querySelectorAll("a[href]"))) {
    const destino = link.getAttribute("href") ?? "";
    if (!destino || destino.startsWith("#")) continue;
    try {
      const alvo = new URL(destino, documento.baseURI);
      if (alvo.protocol === "javascript:") continue;
      anotar(link, alvo.href);
    } catch {
      // Endereço que nem o navegador resolve não vira área clicável.
    }
  }

  // Confirmar presença abre um formulário — isso não existe dentro de um
  // arquivo. No PDF o botão leva ao convite publicado, onde ele abre.
  try {
    const convite = new URL(`/${slug}`, documento.baseURI).href;
    for (const botao of Array.from(papel.querySelectorAll("button"))) anotar(botao, convite);
  } catch {
    // Sem endereço do convite, o botão sai só como desenho.
  }

  return areas;
}

/** O PNG vira uma página só, do tamanho exato do convite — como um convite
 *  impresso em tira, não um A4 cortado no meio. */
async function paraPdf(png: string, alturaCss: number, areas: Area[]) {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({
    unit: "px",
    format: [LARGURA, alturaCss],
    orientation: alturaCss >= LARGURA ? "portrait" : "landscape",
    compress: true,
  });
  pdf.addImage(png, "PNG", 0, 0, LARGURA, alturaCss);
  for (const area of areas) pdf.link(area.x, area.y, area.largura, area.altura, { url: area.url });
  return pdf.output("blob");
}

async function comoArquivo(dataUrl: string) {
  return (await fetch(dataUrl)).blob();
}

function baixar(arquivo: Blob, nome: string) {
  const endereco = URL.createObjectURL(arquivo);
  const link = document.createElement("a");
  link.href = endereco;
  link.download = nome;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(endereco), 1000);
}

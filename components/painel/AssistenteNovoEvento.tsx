"use client";
// Assistente de novo evento: tipo -> dados -> fotos -> presentes -> revisar e publicar.
// O evento é criado como rascunho no fim do passo "dados", para que fotos e
// presentes já sejam salvos de verdade nos passos seguintes.
import Link from "next/link";
import { useState } from "react";
import { mensagemErro, pedirJson } from "@/lib/clienteApi";
import { dataCurta, dataDoFormulario, gerarSlug } from "@/lib/formato";
import { formularioVazio } from "@/lib/formularioEvento";
import type { FormularioEvento, PresentePainel } from "@/lib/tipos";
import { listaDeTipos, TIPOS, type TipoEvento } from "@/lib/tiposEvento";
import CamposEvento from "./CamposEvento";
import CampoSlug from "./CampoSlug";
import EditorFotos from "./EditorFotos";
import EditorPresentes from "./EditorPresentes";
import s from "./painel.module.css";

const PASSOS = ["tipo", "dados", "fotos", "presentes", "revisar"] as const;
type Passo = (typeof PASSOS)[number];

const TITULOS: Record<Passo, string> = {
  tipo: "Que evento você vai criar?",
  dados: "Dados do convite",
  fotos: "Fotos",
  presentes: "Lista de presentes",
  revisar: "Revisar e publicar",
};

export default function AssistenteNovoEvento({ urlBase }: { urlBase: string }) {
  const [passo, setPasso] = useState<Passo>("tipo");
  const [formulario, setFormulario] = useState<FormularioEvento>(formularioVazio("casamento"));
  const [slug, setSlug] = useState("");
  const [slugEditado, setSlugEditado] = useState(false);
  const [eventoId, setEventoId] = useState<string | null>(null);
  const [presentes, setPresentes] = useState<PresentePainel[]>([]);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");

  const indice = PASSOS.indexOf(passo);
  const nomes = formulario.anfitrioes.filter(Boolean);

  function escolherTipo(tipo: TipoEvento) {
    const novo = formularioVazio(tipo);
    // Mantém o que já foi digitado ao trocar de tipo.
    setFormulario({ ...novo, anfitrioes: formulario.anfitrioes, data: formulario.data });
    setPasso("dados");
  }

  function mudarFormulario(valor: FormularioEvento) {
    setFormulario(valor);
    if (!slugEditado) setSlug(gerarSlug(valor.anfitrioes.filter(Boolean).join(" e ")));
  }

  async function tentar(acao: () => Promise<void>) {
    setOcupado(true);
    setErro("");
    try {
      await acao();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  }

  /** Cria (ou atualiza) o rascunho e segue para as fotos. */
  const salvarDados = () =>
    tentar(async () => {
      if (eventoId) {
        await pedirJson(`/api/painel/eventos/${eventoId}`, "PATCH", {
          tipo: formulario.tipo,
          slug,
          dados: formulario,
        });
      } else {
        const criado = await pedirJson<{ id: string }>("/api/painel/eventos", "POST", {
          ...formulario,
          slug,
        });
        setEventoId(criado.id);
      }
      setPasso("fotos");
    });

  const publicar = () =>
    tentar(async () => {
      await pedirJson(`/api/painel/eventos/${eventoId}`, "PATCH", { publicado: true });
      window.location.href = `/painel/eventos/${eventoId}?aba=compartilhar`;
    });

  const dataEscolhida = formulario.data ? dataDoFormulario(formulario.data) : null;

  return (
    <div className={s.campos}>
      <div className={s.passos}>
        {PASSOS.map((p, i) => (
          <span key={p} className={`${s.passo} ${i <= indice ? s.passoFeito : ""}`} />
        ))}
      </div>

      <div>
        <h1 className={s.titulo}>{TITULOS[passo]}</h1>
        <p className={s.subtitulo}>
          Passo {indice + 1} de {PASSOS.length}
        </p>
      </div>

      {erro && <p className={s.erro}>{erro}</p>}

      {passo === "tipo" && (
        <>
          <div className={s.tipos}>
            {listaDeTipos.map(({ tipo, rotulo }) => (
              <button
                key={tipo}
                type="button"
                className={`${s.tipo} ${formulario.tipo === tipo ? s.tipoAtivo : ""}`}
                onClick={() => escolherTipo(tipo)}
              >
                {rotulo}
              </button>
            ))}
          </div>
          <p className={s.ajuda}>
            O tipo define os campos do convite e as sugestões de presentes. Dá para mudar depois.
          </p>
          <Link href="/painel" className={s.textual}>
            Voltar para meus eventos
          </Link>
        </>
      )}

      {passo === "dados" && (
        <>
          <CamposEvento valor={formulario} onChange={mudarFormulario} mostrarPagamento={false} />
          <div onInput={() => setSlugEditado(true)}>
            <CampoSlug
              valor={slug}
              onChange={setSlug}
              eventoId={eventoId ?? undefined}
              urlBase={urlBase}
            />
          </div>
          <div className={s.acoesLinha}>
            <button
              type="button"
              className={`${s.botao} ${s.secundario}`}
              onClick={() => setPasso("tipo")}
            >
              <span>Voltar</span>
            </button>
            <button type="button" className={s.botao} disabled={ocupado} onClick={salvarDados}>
              <span>{ocupado ? "Salvando..." : "Continuar"}</span>
            </button>
          </div>
        </>
      )}

      {passo === "fotos" && eventoId && (
        <>
          <EditorFotos eventoId={eventoId} fotos={formulario.fotos} />
          <div className={s.acoesLinha}>
            <button
              type="button"
              className={`${s.botao} ${s.secundario}`}
              onClick={() => setPasso("dados")}
            >
              <span>Voltar</span>
            </button>
            <button type="button" className={s.botao} onClick={() => setPasso("presentes")}>
              <span>Continuar</span>
            </button>
          </div>
        </>
      )}

      {passo === "presentes" && eventoId && (
        <>
          <EditorPresentes
            eventoId={eventoId}
            presentes={presentes}
            tipo={formulario.tipo}
            key={eventoId}
          />
          <div className={s.acoesLinha}>
            <button
              type="button"
              className={`${s.botao} ${s.secundario}`}
              onClick={() => setPasso("fotos")}
            >
              <span>Voltar</span>
            </button>
            <button type="button" className={s.botao} onClick={() => setPasso("revisar")}>
              <span>Continuar</span>
            </button>
          </div>
        </>
      )}

      {passo === "revisar" && eventoId && (
        <>
          <div className={s.cartao}>
            <div className={s.cartaoNome}>{nomes.join(" e ") || "Sem nomes"}</div>
            <div className={s.cartaoInfo}>
              {TIPOS[formulario.tipo].rotulo}
              {dataEscolhida ? ` · ${dataCurta(dataEscolhida)}` : " · sem data"}
              <br />
              {formulario.localPrincipal.nome || "Sem local"}
              <br />
              {urlBase}/{slug}
            </div>
          </div>

          <p className={s.ajuda}>
            Ao publicar, qualquer pessoa com o link vê o convite. Você pode voltar para rascunho
            quando quiser. Os pagamentos dos presentes são configurados na próxima fase, ao
            conectar sua conta Mercado Pago.
          </p>

          <div className={s.acoes}>
            <button type="button" className={s.botao} disabled={ocupado} onClick={publicar}>
              <span>{ocupado ? "Publicando..." : "Publicar convite"}</span>
            </button>
            <Link
              href={`/painel/eventos/${eventoId}`}
              className={`${s.botao} ${s.secundario}`}
            >
              <span>Salvar como rascunho</span>
            </Link>
            <button type="button" className={s.textual} onClick={() => setPasso("presentes")}>
              Voltar
            </button>
          </div>
        </>
      )}
    </div>
  );
}

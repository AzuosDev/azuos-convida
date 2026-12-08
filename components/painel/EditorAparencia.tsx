"use client";
// Escolha do tema do convite.
//
// Cada opção mostra a miniatura no papel do tema, com os dados reais da festa —
// o anfitrião vê a escolha, não um nome de tema. A prévia ao lado recarrega
// assim que o tema é salvo (evento `azuos:previa`), sem recarregar a página.
import { useState } from "react";
import { mensagemErro, pedirJson } from "@/lib/clienteApi";
import type { TipoEvento } from "@/lib/tiposEvento";
import { MiniConvite, PALETA_DO_TEMA } from "@/components/plataforma/ArteConvite";
import Icone from "@/components/plataforma/Icone";
import { avisarPrevia } from "./PreviaAoVivo";
import s from "./painel.module.css";

export type ResumoTema = {
  slug: string;
  nome: string;
  descricao: string;
  /** Tipos de festa para os quais o tema é sugerido primeiro */
  tiposIndicados: TipoEvento[];
  /** Nome em manuscrita na miniatura */
  script: boolean;
};

type Props = {
  eventoId: string;
  temaAtual: string;
  temas: ResumoTema[];
  /** Temas que o plano da conta libera; os outros aparecem cadeado */
  liberados: string[];
  /** Dados reais da festa, para a miniatura não ser um exemplo genérico */
  exemplo: { topo: string; nome: string; data: string };
};

export default function EditorAparencia({ eventoId, temaAtual, temas, liberados, exemplo }: Props) {
  const [atual, setAtual] = useState(temaAtual);
  const [salvando, setSalvando] = useState("");
  const [erro, setErro] = useState("");

  async function escolher(slug: string) {
    if (slug === atual || salvando) return;
    const anterior = atual;
    setAtual(slug);
    setSalvando(slug);
    setErro("");
    try {
      await pedirJson(`/api/painel/eventos/${eventoId}`, "PATCH", { tema: slug });
      avisarPrevia();
    } catch (e) {
      setAtual(anterior);
      setErro(mensagemErro(e));
    } finally {
      setSalvando("");
    }
  }

  return (
    <>
      <div className={s.grade}>
        {temas.map((tema) => {
          const liberado = liberados.includes(tema.slug);
          const escolhido = tema.slug === atual;
          return (
            <button
              key={tema.slug}
              type="button"
              className={s.opcao}
              aria-pressed={escolhido}
              disabled={!liberado || Boolean(salvando)}
              onClick={() => escolher(tema.slug)}
            >
              <span className={s.opcaoArte}>
                <MiniConvite
                  paleta={PALETA_DO_TEMA[tema.slug] ?? "creme"}
                  topo={exemplo.topo}
                  nome={exemplo.nome}
                  data={exemplo.data}
                  script={tema.script}
                />
                <span className={s.selecao}>
                  <Icone nome="check" />
                </span>
              </span>
              <span className={s.opcaoLegenda}>
                <span className={s.opcaoNome}>
                  {tema.nome}
                  {!liberado && <span className={s.chip}>planos pagos</span>}
                </span>
                <span className={s.opcaoTexto}>{tema.descricao}</span>
              </span>
            </button>
          );
        })}
      </div>

      {erro && <p className={s.erro}>{erro}</p>}

      {liberados.length < temas.length && (
        <p className={s.notaRoxa}>
          O plano atual libera <b>{liberados.length}</b> de {temas.length} temas. Os demais entram
          quando você publicar num plano pago.
        </p>
      )}
    </>
  );
}

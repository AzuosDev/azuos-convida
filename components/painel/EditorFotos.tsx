"use client";
/* eslint-disable @next/next/no-img-element */
// Fotos do convite. Comprime no navegador (1600px, JPEG 80%) e sobe para o Vercel Blob.
import { useState } from "react";
import { mensagemErro, pedirJson } from "@/lib/clienteApi";
import { enviarFoto } from "@/lib/imagem";
import s from "./painel.module.css";

type Fotos = { topo: string; meio: string; final: string };
type Posicao = keyof Fotos;

const SLOTS: { posicao: Posicao; rotulo: string }[] = [
  { posicao: "topo", rotulo: "Foto do topo" },
  { posicao: "meio", rotulo: "Foto do meio" },
  { posicao: "final", rotulo: "Foto final" },
];

export default function EditorFotos({
  eventoId,
  fotos: iniciais,
}: {
  eventoId: string;
  fotos: Fotos;
}) {
  const [fotos, setFotos] = useState<Fotos>(iniciais);
  const [enviando, setEnviando] = useState<Posicao | null>(null);
  const [erro, setErro] = useState("");

  async function salvar(novas: Fotos) {
    setFotos(novas);
    await pedirJson(`/api/painel/eventos/${eventoId}`, "PATCH", { fotos: novas });
  }

  async function escolher(posicao: Posicao, arquivo: File | undefined) {
    if (!arquivo) return;
    setEnviando(posicao);
    setErro("");
    try {
      const url = await enviarFoto(arquivo);
      await salvar({ ...fotos, [posicao]: url });
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setEnviando(null);
    }
  }

  async function remover(posicao: Posicao) {
    setErro("");
    try {
      await salvar({ ...fotos, [posicao]: "" });
    } catch (e) {
      setErro(mensagemErro(e));
    }
  }

  return (
    <div className={s.fotos}>
      <p className={`${s.ajuda} ${s.fotosLargura}`}>
        Fotos na vertical ou quadradas funcionam melhor no celular. Enviamos uma versão reduzida
        (até 1600px) para o convite abrir rápido.
      </p>

      {erro && <p className={`${s.erro} ${s.fotosLargura}`}>{erro}</p>}

      {SLOTS.map(({ posicao, rotulo }) => (
        <div className={s.slotFoto} key={posicao}>
          <div className={s.slotImagem}>
            {fotos[posicao] ? (
              <img src={fotos[posicao]} alt={rotulo} />
            ) : (
              <span>{enviando === posicao ? "Enviando..." : "Sem foto"}</span>
            )}
          </div>
          <div className={s.slotBarra}>
            <span className={s.slotRotulo}>{rotulo}</span>
            <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
              {fotos[posicao] && (
                <button type="button" className={s.textual} onClick={() => remover(posicao)}>
                  Remover
                </button>
              )}
              <label className={s.escolher}>
                {enviando === posicao ? "Enviando..." : fotos[posicao] ? "Trocar" : "Escolher"}
                <input
                  className={s.arquivo}
                  type="file"
                  accept="image/*"
                  disabled={enviando !== null}
                  onChange={(e) => {
                    escolher(posicao, e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </label>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

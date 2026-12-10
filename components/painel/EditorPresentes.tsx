"use client";
/* eslint-disable @next/next/no-img-element */
// Lista de presentes: criar, editar, ativar/desativar, reordenar e excluir.
// Em grade de cards, com a foto no mesmo corte 4/3 do cartao do convite —
// assim o anfitriao confere aqui o que o convidado vai ver.
import { useState } from "react";
import { mensagemErro, pedirJson } from "@/lib/clienteApi";
import { brl } from "@/lib/formato";
import { enviarFoto } from "@/lib/imagem";
import Icone from "@/components/plataforma/Icone";
import type { PresentePainel } from "@/lib/tipos";
import { TIPOS, type TipoEvento } from "@/lib/tiposEvento";
import s from "./painel.module.css";

type Rascunho = { nome: string; valor: string; cotas: string; imagem: string };

const VAZIO: Rascunho = { nome: "", valor: "", cotas: "", imagem: "" };

const paraRascunho = (p: PresentePainel): Rascunho => ({
  nome: p.nome,
  valor: String(p.valor),
  cotas: p.cotas == null ? "" : String(p.cotas),
  imagem: p.imagem,
});

export default function EditorPresentes({
  eventoId,
  presentes: iniciais,
  tipo,
  limite,
}: {
  eventoId: string;
  presentes: PresentePainel[];
  tipo: TipoEvento;
  /** Presentes que o plano da conta permite. null = sem limite de plano. */
  limite: number | null;
}) {
  const [presentes, setPresentes] = useState(iniciais);
  const [editando, setEditando] = useState<string | null>(null);
  const [rascunho, setRascunho] = useState<Rascunho>(VAZIO);
  const [criando, setCriando] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");

  const base = `/api/painel/eventos/${eventoId}/presentes`;
  const sugestoes = TIPOS[tipo].sugestoesPresentes;
  // O limite vale no servidor (rota de presentes); aqui ele só aparece na tela,
  // no lugar onde o anfitrião bate nele.
  const noLimite = limite !== null && presentes.length >= limite;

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

  const corpoDoRascunho = (r: Rascunho) => ({
    nome: r.nome,
    valor: r.valor,
    cotas: r.cotas ? Number(r.cotas) : null,
    imagem: r.imagem,
  });

  const criar = () =>
    tentar(async () => {
      const { presente } = await pedirJson<{ presente: PresentePainel }>(
        base,
        "POST",
        corpoDoRascunho(rascunho)
      );
      setPresentes((lista) => [...lista, presente]);
      setRascunho(VAZIO);
      setCriando(false);
    });

  const salvarEdicao = (id: string) =>
    tentar(async () => {
      const { presente } = await pedirJson<{ presente: PresentePainel }>(
        `${base}/${id}`,
        "PATCH",
        corpoDoRascunho(rascunho)
      );
      setPresentes((lista) => lista.map((p) => (p.id === id ? presente : p)));
      setEditando(null);
    });

  const alternar = (p: PresentePainel) =>
    tentar(async () => {
      const { presente } = await pedirJson<{ presente: PresentePainel }>(
        `${base}/${p.id}`,
        "PATCH",
        { ativo: !p.ativo }
      );
      setPresentes((lista) => lista.map((item) => (item.id === p.id ? presente : item)));
    });

  const excluir = (p: PresentePainel) =>
    tentar(async () => {
      if (!confirm(`Excluir "${p.nome}" da lista?`)) return;
      await pedirJson(`${base}/${p.id}`, "DELETE");
      setPresentes((lista) => lista.filter((item) => item.id !== p.id));
    });

  const mover = (indice: number, passo: number) =>
    tentar(async () => {
      const destino = indice + passo;
      if (destino < 0 || destino >= presentes.length) return;
      const lista = [...presentes];
      [lista[indice], lista[destino]] = [lista[destino], lista[indice]];
      setPresentes(lista);
      await pedirJson(base, "PUT", { ids: lista.map((p) => p.id) });
    });

  const aplicarSugestoes = () =>
    tentar(async () => {
      const { presentes: criados } = await pedirJson<{ presentes: PresentePainel[] }>(
        base,
        "POST",
        { aplicarSugestoes: true }
      );
      setPresentes((lista) => [...lista, ...criados]);
    });

  const subirFoto = (arquivo: File | undefined) =>
    tentar(async () => {
      if (!arquivo) return;
      const url = await enviarFoto(arquivo);
      setRascunho((r) => ({ ...r, imagem: url }));
    });

  function formulario(aoSalvar: () => void, aoCancelar: () => void, rotulo: string) {
    return (
      <div className={s.grupo}>
        <div className={s.campo}>
          <label>Nome do presente</label>
          <input
            value={rascunho.nome}
            placeholder="Ex: Jogo de panelas"
            onChange={(e) => setRascunho({ ...rascunho, nome: e.target.value })}
          />
        </div>
        <div className={s.linha}>
          <div className={s.campo}>
            <label>Valor (R$)</label>
            <input
              inputMode="decimal"
              value={rascunho.valor}
              onChange={(e) => setRascunho({ ...rascunho, valor: e.target.value })}
            />
          </div>
          <div className={s.campo}>
            <label>Cotas (opcional)</label>
            <input
              inputMode="numeric"
              value={rascunho.cotas}
              placeholder="Ilimitado"
              onChange={(e) =>
                setRascunho({ ...rascunho, cotas: e.target.value.replace(/\D/g, "") })
              }
            />
          </div>
        </div>
        <div className={`${s.slotBarra} ${s.slotBarraSolta}`}>
          <span className={s.slotRotulo}>{rascunho.imagem ? "Foto escolhida" : "Sem foto"}</span>
          <label className={s.escolher}>
            {rascunho.imagem ? "Trocar foto" : "Enviar foto"}
            <input
              className={s.arquivo}
              type="file"
              accept="image/*"
              onChange={(e) => {
                subirFoto(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </label>
        </div>
        <div className={s.acoesLinha}>
          <button type="button" className={s.botao} disabled={ocupado} onClick={aoSalvar}>
            <span>{rotulo}</span>
          </button>
          <button
            type="button"
            className={`${s.botao} ${s.secundario}`}
            disabled={ocupado}
            onClick={aoCancelar}
          >
            <span>Cancelar</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={s.campos}>
      {erro && <p className={s.erro}>{erro}</p>}

      {presentes.length === 0 && !criando && (
        <>
          <p className={s.vazio}>
            A lista está vazia. Comece com as sugestões para {TIPOS[tipo].rotulo.toLowerCase()} e
            edite o que quiser.
          </p>
          <button
            type="button"
            className={s.botao}
            disabled={ocupado}
            onClick={aplicarSugestoes}
          >
            <span>Usar lista sugerida ({sugestoes.length} itens)</span>
          </button>
        </>
      )}

      <div className={s.presentes}>
        {presentes.map((presente, indice) => (
          <div key={presente.id} className={editando === presente.id ? s.presenteEditando : undefined}>
            <div className={`${s.presente} ${presente.ativo ? "" : s.presenteInativo}`}>
              {presente.imagem ? (
                <img className={s.presenteFoto} src={presente.imagem} alt="" />
              ) : (
                <div className={s.presenteSemFoto}>
                  <Icone nome="presente" />
                </div>
              )}

              <div className={s.presenteBotoes}>
                <button
                  className={s.mover}
                  title="Mover para trás"
                  disabled={indice === 0 || ocupado}
                  onClick={() => mover(indice, -1)}
                >
                  <Icone nome="esquerda" />
                </button>
                <button
                  className={s.mover}
                  title="Mover para frente"
                  disabled={indice === presentes.length - 1 || ocupado}
                  onClick={() => mover(indice, 1)}
                >
                  <Icone nome="direita" />
                </button>
              </div>

              <div className={s.presenteCorpo}>
                <div className={s.presenteNome}>{presente.nome}</div>
                <div className={s.presenteValor}>
                  {brl(presente.valor)}
                  {presente.cotas ? ` · ${presente.cotas} cotas` : ""}
                  {presente.ativo ? "" : " · desativado"}
                </div>
                <div className={s.presenteAcoes}>
                  <button
                    onClick={() => {
                      setEditando(presente.id);
                      setRascunho(paraRascunho(presente));
                      setCriando(false);
                    }}
                  >
                    Editar
                  </button>
                  <button disabled={ocupado} onClick={() => alternar(presente)}>
                    {presente.ativo ? "Desativar" : "Ativar"}
                  </button>
                  <button disabled={ocupado} onClick={() => excluir(presente)}>
                    Excluir
                  </button>
                </div>
              </div>
            </div>

            {editando === presente.id &&
              formulario(
                () => salvarEdicao(presente.id),
                () => setEditando(null),
                "Salvar presente"
              )}
          </div>
        ))}
      </div>

      {noLimite && (
        <p className={s.aviso}>
          A lista chegou aos {limite} presentes do seu plano. Para acrescentar outro, exclua um
          presente ou publique esta festa num plano com lista maior.
        </p>
      )}

      {criando ? (
        formulario(criar, () => setCriando(false), "Adicionar à lista")
      ) : (
        <button
          type="button"
          className={`${s.botao} ${s.secundario}`}
          disabled={noLimite}
          onClick={() => {
            setRascunho(VAZIO);
            setCriando(true);
            setEditando(null);
          }}
        >
          <span>Adicionar presente</span>
        </button>
      )}

      {presentes.length > 0 && sugestoes.length > 0 && !criando && !noLimite && (
        <button type="button" className={s.textual} disabled={ocupado} onClick={aplicarSugestoes}>
          Acrescentar a lista sugerida para {TIPOS[tipo].rotulo.toLowerCase()}
        </button>
      )}

      {limite !== null && !noLimite && (
        <p className={s.ajuda}>
          {presentes.length} de {limite} presentes do seu plano.
        </p>
      )}
    </div>
  );
}

"use client";
// Aba Dados: edita o convite, troca o endereço, publica e exclui.
import { useRouter } from "next/navigation";
import { useState } from "react";
import { mensagemErro, pedirJson } from "@/lib/clienteApi";
import type { FormularioEvento } from "@/lib/tipos";
import { listaDeTipos } from "@/lib/tiposEvento";
import CamposEvento from "./CamposEvento";
import CampoSlug from "./CampoSlug";
import s from "./painel.module.css";

export default function AbaDados({
  eventoId,
  formulario: iniciais,
  slug: slugInicial,
  publicado: publicadoInicial,
  urlBase,
}: {
  eventoId: string;
  formulario: FormularioEvento;
  slug: string;
  publicado: boolean;
  urlBase: string;
}) {
  const router = useRouter();
  const [formulario, setFormulario] = useState(iniciais);
  const [slug, setSlug] = useState(slugInicial);
  const [publicado, setPublicado] = useState(publicadoInicial);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [salvo, setSalvo] = useState(false);

  async function tentar(acao: () => Promise<void>) {
    setOcupado(true);
    setErro("");
    setSalvo(false);
    try {
      await acao();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  }

  const salvar = () =>
    tentar(async () => {
      await pedirJson(`/api/painel/eventos/${eventoId}`, "PATCH", {
        tipo: formulario.tipo,
        slug,
        dados: formulario,
      });
      setSalvo(true);
      router.refresh();
    });

  const alternarPublicacao = () =>
    tentar(async () => {
      // Salva antes de publicar para a validação olhar os dados atuais.
      await pedirJson(`/api/painel/eventos/${eventoId}`, "PATCH", {
        tipo: formulario.tipo,
        slug,
        dados: formulario,
      });
      const resposta = await pedirJson<{ publicado: boolean }>(
        `/api/painel/eventos/${eventoId}`,
        "PATCH",
        { publicado: !publicado }
      );
      setPublicado(resposta.publicado);
      router.refresh();
    });

  const excluir = () =>
    tentar(async () => {
      if (!confirm("Excluir este evento e toda a lista de presentes? Não dá para desfazer."))
        return;
      await pedirJson(`/api/painel/eventos/${eventoId}`, "DELETE");
      router.push("/painel");
    });

  return (
    <div className={s.campos}>
      {erro && <p className={s.erro}>{erro}</p>}
      {salvo && <p className={s.sucesso}>Alterações salvas.</p>}

      <div className={s.campo}>
        <label>Tipo de evento</label>
        <select
          value={formulario.tipo}
          onChange={(e) =>
            setFormulario({ ...formulario, tipo: e.target.value as FormularioEvento["tipo"] })
          }
        >
          {listaDeTipos.map(({ tipo, rotulo }) => (
            <option key={tipo} value={tipo}>
              {rotulo}
            </option>
          ))}
        </select>
        <p className={s.ajuda}>
          Ao mudar o tipo, os campos que o novo tipo não usa deixam de aparecer no convite.
        </p>
      </div>

      <CamposEvento valor={formulario} onChange={setFormulario} />

      <CampoSlug valor={slug} onChange={setSlug} eventoId={eventoId} urlBase={urlBase} />

      <div className={s.acoes}>
        <button type="button" className={s.botao} disabled={ocupado} onClick={salvar}>
          <span>{ocupado ? "Salvando..." : "Salvar alterações"}</span>
        </button>
        <button
          type="button"
          className={`${s.botao} ${s.secundario}`}
          disabled={ocupado}
          onClick={alternarPublicacao}
        >
          <span>{publicado ? "Voltar para rascunho" : "Publicar convite"}</span>
        </button>
        <button
          type="button"
          className={`${s.botao} ${s.secundario} ${s.perigo}`}
          disabled={ocupado}
          onClick={excluir}
        >
          <span>Excluir evento</span>
        </button>
      </div>
    </div>
  );
}

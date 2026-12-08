"use client";
// Seção "Dados da festa": edita o convite, troca o endereço e exclui o evento.
// Publicar fica no topo do editor (AcaoPublicar), sempre no mesmo lugar — por
// isso aqui avisamos quando há alteração ainda não salva, para ninguém publicar
// uma versão antiga sem perceber.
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
  publicado,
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
  const [alterado, setAlterado] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [salvo, setSalvo] = useState(false);

  function mudarFormulario(valor: FormularioEvento) {
    setFormulario(valor);
    setAlterado(true);
    setSalvo(false);
  }

  function mudarSlug(valor: string) {
    setSlug(valor);
    setAlterado(true);
    setSalvo(false);
  }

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
      setAlterado(false);
      router.refresh();
    });

  const excluir = () =>
    tentar(async () => {
      if (!confirm("Excluir esta festa e toda a lista de presentes? Não dá para desfazer."))
        return;
      await pedirJson(`/api/painel/eventos/${eventoId}`, "DELETE");
      router.push("/painel");
    });

  return (
    <div className={s.campos}>
      {erro && <p className={s.erro}>{erro}</p>}
      {salvo && <p className={s.sucesso}>Alterações salvas.</p>}
      {alterado && !salvo && (
        <p className={s.aviso}>
          Você mexeu em algo e ainda não salvou. {publicado ? "O convite no ar continua com a versão anterior." : "Salve para a prévia acompanhar."}
        </p>
      )}

      <div className={s.campo}>
        <label htmlFor="tipo-evento">Tipo de festa</label>
        <select
          id="tipo-evento"
          value={formulario.tipo}
          onChange={(e) =>
            mudarFormulario({ ...formulario, tipo: e.target.value as FormularioEvento["tipo"] })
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

      <CamposEvento valor={formulario} onChange={mudarFormulario} />

      <CampoSlug valor={slug} onChange={mudarSlug} eventoId={eventoId} urlBase={urlBase} />

      <hr className={s.separa} />

      <div className={s.acoes}>
        <button type="button" className={s.botao} disabled={ocupado} onClick={salvar}>
          {ocupado ? "Salvando..." : "Salvar alterações"}
        </button>
        <button
          type="button"
          className={`${s.botao} ${s.secundario} ${s.perigo}`}
          disabled={ocupado}
          onClick={excluir}
        >
          Excluir esta festa
        </button>
      </div>
    </div>
  );
}

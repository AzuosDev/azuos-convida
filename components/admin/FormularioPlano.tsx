"use client";
// Edição de um plano. É o que a landing e as regras de limite passam a ler.
// Campo vazio em um limite = ilimitado.
import { useRouter } from "next/navigation";
import { useState } from "react";
import pa from "@/components/painel/painel.module.css";
import Icone from "@/components/plataforma/Icone";
import { mensagemErro, pedirJson } from "@/lib/clienteApi";
import type { PlanoView } from "@/lib/planos";
import { TIPOS, TIPOS_EVENTO, type TipoEvento } from "@/lib/tiposEvento";
import s from "./admin.module.css";

const texto = (valor: number | null) => (valor === null ? "" : String(valor));

export default function FormularioPlano({ plano }: { plano: PlanoView }) {
  const [nome, setNome] = useState(plano.nome);
  const [preco, setPreco] = useState(plano.preco === null ? "" : String(plano.preco));
  const [resumo, setResumo] = useState(plano.resumo);
  const [eventosAtivos, setEventosAtivos] = useState(texto(plano.limites.eventosAtivos));
  const [presentes, setPresentes] = useState(texto(plano.limites.presentes));
  const [temas, setTemas] = useState(texto(plano.limites.temas));
  const [cotas, setCotas] = useState(plano.limites.cotas);
  const [taxa, setTaxa] = useState(String(plano.taxaPercentual));
  const [tipos, setTipos] = useState<TipoEvento[]>(plano.tiposEvento);
  const [destaque, setDestaque] = useState(plano.destaque);
  const [ativo, setAtivo] = useState(plano.ativo);

  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [recado, setRecado] = useState("");
  const router = useRouter();

  function alternarTipo(tipo: TipoEvento) {
    setTipos((atual) =>
      atual.includes(tipo) ? atual.filter((t) => t !== tipo) : [...atual, tipo]
    );
  }

  async function salvar() {
    setOcupado(true);
    setErro("");
    setRecado("");
    try {
      await pedirJson(`/api/admin/planos/${plano.chave}`, "PATCH", {
        nome,
        preco,
        resumo,
        tiposEvento: tipos,
        limites: { eventosAtivos, presentes, temas, cotas },
        taxaPercentual: taxa,
        destaque,
        ativo,
      });
      setRecado("Plano salvo. A landing já mostra os novos valores.");
      router.refresh();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <div className={s.formPlano}>
      <div className={s.formPlanoTopo}>
        <Icone nome="cartao" />
        <span className={s.chaveePlano}>{plano.nome}</span>
        <span className={pa.espaco} />
        <span className={pa.chip}>{plano.chave}</span>
      </div>

      <label className={pa.campo}>
        <span className={pa.rotulo}>Nome do plano</span>
        <input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={40} />
      </label>

      <div className={s.dupla}>
        <label className={pa.campo}>
          <span className={pa.rotulo}>Preço por evento (R$)</span>
          <input
            type="number"
            min={0}
            step="1"
            value={preco}
            placeholder="a definir"
            onChange={(e) => setPreco(e.target.value)}
          />
        </label>
        <label className={pa.campo}>
          <span className={pa.rotulo}>Taxa por presente (%)</span>
          <input
            type="number"
            min={0}
            max={30}
            step="0.5"
            value={taxa}
            onChange={(e) => setTaxa(e.target.value)}
          />
        </label>
      </div>

      <p className={s.ajudaCampo}>
        Preço vazio: a landing escreve &ldquo;Preço a definir&rdquo; e este tipo de festa não pode ser
        publicado até o valor ser decidido. Preço 0 = publicação grátis.
      </p>

      <label className={pa.campo}>
        <span className={pa.rotulo}>Frase do cartão na landing</span>
        <textarea
          rows={2}
          value={resumo}
          onChange={(e) => setResumo(e.target.value)}
          maxLength={140}
        />
      </label>

      <div className={s.dupla}>
        <label className={pa.campo}>
          <span className={pa.rotulo}>Festas publicadas</span>
          <input
            type="number"
            min={1}
            value={eventosAtivos}
            placeholder="ilimitado"
            onChange={(e) => setEventosAtivos(e.target.value)}
          />
        </label>
        <label className={pa.campo}>
          <span className={pa.rotulo}>Presentes por festa</span>
          <input
            type="number"
            min={1}
            value={presentes}
            placeholder="ilimitado"
            onChange={(e) => setPresentes(e.target.value)}
          />
        </label>
      </div>

      <label className={pa.campo}>
        <span className={pa.rotulo}>Temas liberados</span>
        <input
          type="number"
          min={1}
          value={temas}
          placeholder="todos"
          onChange={(e) => setTemas(e.target.value)}
        />
      </label>
      <p className={s.ajudaCampo}>Campo vazio em qualquer limite acima = sem limite.</p>

      <label className={s.marcar}>
        <input type="checkbox" checked={cotas} onChange={(e) => setCotas(e.target.checked)} />
        Permite dividir o presente em cotas
      </label>

      <div className={pa.campo}>
        <span className={pa.rotulo}>Tipos de festa deste plano</span>
        <div className={s.itemEtiquetas}>
          {TIPOS_EVENTO.map((tipo) => (
            <label key={tipo} className={s.marcar}>
              <input
                type="checkbox"
                checked={tipos.includes(tipo)}
                onChange={() => alternarTipo(tipo)}
              />
              {TIPOS[tipo].rotulo}
            </label>
          ))}
        </div>
        <p className={s.ajudaCampo}>Nenhum marcado = o plano serve para qualquer festa.</p>
      </div>

      <label className={s.marcar}>
        <input
          type="checkbox"
          checked={destaque}
          onChange={(e) => setDestaque(e.target.checked)}
        />
        Destacar este cartão na landing
      </label>
      <label className={s.marcar}>
        <input type="checkbox" checked={ativo} onChange={(e) => setAtivo(e.target.checked)} />
        Mostrar na landing
      </label>

      <button type="button" className={`${pa.botao} ${pa.pequeno}`} disabled={ocupado} onClick={salvar}>
        <Icone nome="check" />
        Salvar plano
      </button>

      {erro && <p className={pa.erro}>{erro}</p>}
      {recado && <p className={pa.sucesso}>{recado}</p>}
    </div>
  );
}

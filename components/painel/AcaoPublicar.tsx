"use client";
// Publicar / voltar para rascunho, no topo do editor.
// Fica sempre no mesmo lugar: o anfitrião nunca precisa procurar onde publica.
// O servidor é quem valida o que falta (nomes, data, endereço) e devolve a
// pendência em texto — aqui só mostramos a resposta.
import { useRouter } from "next/navigation";
import { useState } from "react";
import { mensagemErro, pedirJson } from "@/lib/clienteApi";
import s from "./painel.module.css";

export default function AcaoPublicar({
  eventoId,
  publicado,
}: {
  eventoId: string;
  publicado: boolean;
}) {
  const router = useRouter();
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");

  async function alternar() {
    if (publicado && !confirm("Voltar o convite para rascunho? O link sai do ar.")) return;
    setOcupado(true);
    setErro("");
    try {
      await pedirJson(`/api/painel/eventos/${eventoId}`, "PATCH", { publicado: !publicado });
      router.refresh();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className={`${s.botao} ${s.pequeno} ${publicado ? s.secundario : ""}`}
        disabled={ocupado}
        onClick={alternar}
      >
        {ocupado ? "Um instante..." : publicado ? "Despublicar" : "Publicar"}
      </button>
      {erro && (
        <p className={`${s.erro} ${s.recadoFlutuante}`} role="alert">
          {erro}
        </p>
      )}
    </>
  );
}

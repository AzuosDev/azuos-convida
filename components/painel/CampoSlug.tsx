"use client";
// Endereço do convite. Gerado a partir dos nomes, editável e validado como único.
import { useEffect, useState } from "react";
import s from "./painel.module.css";

type Props = {
  valor: string;
  onChange: (valor: string) => void;
  /** Id do evento ao editar — o próprio slug não conta como "em uso". */
  eventoId?: string;
  urlBase: string;
};

export default function CampoSlug({ valor, onChange, eventoId, urlBase }: Props) {
  const [estado, setEstado] = useState<{ conferindo: boolean; erro: string; livre: boolean }>({
    conferindo: false,
    erro: "",
    livre: false,
  });

  useEffect(() => {
    if (!valor) {
      setEstado({ conferindo: false, erro: "", livre: false });
      return;
    }
    setEstado((e) => ({ ...e, conferindo: true, erro: "", livre: false }));

    const tempo = setTimeout(async () => {
      try {
        const busca = new URLSearchParams({ slug: valor });
        if (eventoId) busca.set("eventoId", eventoId);
        const resposta = await fetch(`/api/painel/slug?${busca}`);
        const dados = (await resposta.json()) as { disponivel?: boolean; erro?: string };
        setEstado({
          conferindo: false,
          erro: dados.erro ?? "",
          livre: Boolean(dados.disponivel),
        });
      } catch {
        setEstado({ conferindo: false, erro: "", livre: false });
      }
    }, 450);

    return () => clearTimeout(tempo);
  }, [valor, eventoId]);

  return (
    <div className={s.campo}>
      <label>Endereço do convite</label>
      <input
        value={valor}
        placeholder="talita-e-kel"
        onChange={(e) =>
          onChange(
            e.target.value
              .toLowerCase()
              .normalize("NFD")
              .replace(/[\u0300-\u036f]/g, "")
              .replace(/[^a-z0-9-]/g, "-")
              .replace(/-{2,}/g, "-")
              .slice(0, 60)
          )
        }
      />
      <p className={s.ajuda}>
        {urlBase}/{valor || "seu-evento"}
      </p>
      {estado.conferindo && <p className={s.ajuda}>Conferindo se está livre...</p>}
      {!estado.conferindo && estado.erro && <p className={s.erro}>{estado.erro}</p>}
      {!estado.conferindo && estado.livre && <p className={s.sucesso}>Endereço disponível.</p>}
    </div>
  );
}

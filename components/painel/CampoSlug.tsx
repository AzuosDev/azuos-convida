"use client";
// Endereço do convite. Gerado a partir dos nomes, editável e validado como único.
// O domínio faz parte do campo: o anfitrião vê o link inteiro enquanto digita.
import { useEffect, useState } from "react";
import s from "./painel.module.css";

type Props = {
  valor: string;
  onChange: (valor: string) => void;
  /** Id do evento ao editar — o próprio slug não conta como "em uso". */
  eventoId?: string;
  urlBase: string;
};

/** Mesma limpeza do servidor: minúsculas, sem acento, só letras, números e hífen. */
function limpar(bruto: string) {
  return bruto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9-]/g, "-")
    .replace(/-{2,}/g, "-")
    .slice(0, 60);
}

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
      <label htmlFor="endereco-convite">Endereço do convite</label>
      <div className={s.prefixo}>
        <span>{urlBase}/</span>
        <input
          id="endereco-convite"
          value={valor}
          placeholder="talita-e-kel"
          autoCapitalize="none"
          spellCheck={false}
          onChange={(e) => onChange(limpar(e.target.value))}
        />
      </div>
      {estado.conferindo && <p className={s.ajuda}>Conferindo se está livre...</p>}
      {!estado.conferindo && estado.erro && <p className={s.erro}>{estado.erro}</p>}
      {!estado.conferindo && estado.livre && (
        <p className={s.ajuda}>
          <b className={s.ok}>Disponível.</b> Use letras, números e hífen.
        </p>
      )}
      {!estado.conferindo && !estado.erro && !estado.livre && (
        <p className={s.ajuda}>É o link que vai para o WhatsApp. Letras, números e hífen.</p>
      )}
    </div>
  );
}

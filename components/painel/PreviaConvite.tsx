// Prévia do convite em tamanho de leitura, dentro do editor.
// O iframe é a fronteira: o convite roda num documento próprio, carregando só o
// CSS do tema do evento. Nenhuma variável --az-* da plataforma chega lá dentro,
// e nenhuma regra do tema volta para cá.
import Icone from "@/components/plataforma/Icone";
import s from "./painel.module.css";

export default function PreviaConvite({
  eventoId,
  publicado,
  slug,
}: {
  eventoId: string;
  publicado: boolean;
  slug: string;
}) {
  return (
    <div className={s.campos}>
      {!publicado && (
        <p className={s.aviso}>
          O convite ainda é um rascunho: você vê a prévia, mas quem abrir o link vê a página de
          "não encontrado". Publique no botão do topo.
        </p>
      )}

      <div className={s.previa}>
        <iframe
          className={s.previaQuadro}
          src={`/previa/${eventoId}`}
          title="Prévia do convite"
          loading="lazy"
        />
      </div>

      <a
        className={`${s.botao} ${s.secundario}`}
        href={publicado ? `/${slug}` : `/previa/${eventoId}`}
        target="_blank"
        rel="noopener"
      >
        <Icone nome="olho" />
        Abrir em uma aba nova
      </a>
    </div>
  );
}

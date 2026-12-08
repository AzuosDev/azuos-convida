// Pré-visualização do convite dentro do painel.
// O iframe é a fronteira: o convite roda num documento próprio, carregando só o
// CSS do tema do evento. Nenhuma variável --az-* da plataforma chega lá dentro,
// e nenhuma regra do tema volta para cá.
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
      <h2 className={s.secaoTitulo}>Prévia do convite</h2>
      <p className={s.ajuda}>
        É exatamente o que seu convidado vê ao abrir o link, com o tema do evento. Role dentro do
        quadro para ver o convite inteiro.
      </p>

      {!publicado && (
        <p className={s.aviso}>
          O convite ainda é um rascunho. Você consegue ver a prévia, mas quem abrir o link vê a
          página de "não encontrado". Publique na aba Dados.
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
        Abrir em uma aba nova
      </a>
    </div>
  );
}

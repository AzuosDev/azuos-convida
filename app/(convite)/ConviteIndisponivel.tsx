// Página mostrada quando o endereço existe mas o convite não está no ar:
// ainda é rascunho, está aguardando a publicação ou a validade venceu.
// De propósito, nada do evento aparece aqui — nem nomes, nem data, nem fotos.
import s from "./convite.module.css";

export default function ConviteIndisponivel({ expirado = false }: { expirado?: boolean }) {
  return (
    <div className={s.aviso}>
      <div className={s.avisoCaixa}>
        <span className={s.avisoSelo} aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <rect x="3" y="5.5" width="18" height="13" rx="2.2" />
            <path d="m3.6 7 7.3 5.3a2 2 0 0 0 2.2 0L20.4 7" />
          </svg>
        </span>

        <h1 className={s.avisoTitulo}>
          {expirado ? "Este convite saiu do ar" : "Este convite ainda não foi publicado"}
        </h1>

        <p className={s.avisoTexto}>
          {expirado
            ? "A festa já passou e a página do convite foi encerrada. Se precisar dela de novo, fale com quem enviou o link."
            : "Quem está organizando a festa ainda não liberou o convite. Guarde o link: assim que ele for publicado, a página abre aqui mesmo."}
        </p>

        <p className={s.avisoMarca}>
          <a href="https://azuosconvida.com.br">Azuos Convida</a>
        </p>
      </div>
    </div>
  );
}

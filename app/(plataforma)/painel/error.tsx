"use client";
// Estado de erro do painel. Mensagem acolhedora, nunca o stack do servidor.
import s from "@/components/painel/painel.module.css";

export default function ErroPainel({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className={s.conteudo}>
      <h1 className={s.titulo}>Algo não carregou</h1>
      <p className={s.erro}>
        Não conseguimos abrir esta parte do painel agora. Seus eventos e presentes estão salvos.
      </p>
      <div className={s.acoes}>
        <button type="button" className={s.botao} onClick={reset}>
          Tentar de novo
        </button>
      </div>
    </main>
  );
}

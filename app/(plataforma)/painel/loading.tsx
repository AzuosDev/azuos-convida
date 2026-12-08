// Estado de carregando do painel, no esqueleto da marca.
import s from "@/components/painel/painel.module.css";

export default function CarregandoPainel() {
  return (
    <div className={s.carregando} aria-busy="true" aria-live="polite">
      <div className={`${s.esqueleto} ${s.esqueletoTitulo}`} />
      <div className={s.esqueleto} style={{ width: "60%" }} />
      <div className={s.esqueletoGrade}>
        <div className={`${s.esqueleto} ${s.esqueletoCartao}`} />
        <div className={`${s.esqueleto} ${s.esqueletoCartao}`} />
        <div className={`${s.esqueleto} ${s.esqueletoCartao}`} />
      </div>
      <span className={s.ajuda}>Carregando suas festas…</span>
    </div>
  );
}

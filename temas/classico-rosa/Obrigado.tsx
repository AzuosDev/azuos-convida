import Link from "next/link";
import type { PropsObrigado } from "../tipos";
import "./fontes";
import s from "./tema.module.css";

export default function Obrigado({ evento, status }: PropsObrigado) {
  const pendente = status === "pendente";
  return (
    <main className={`${s.convite} ${s.obrigado}`}>
      <h1 className={s.obrigadoTitulo}>Obrigado!</h1>
      <p className={`${s.caps} ${s.obrigadoTexto}`}>
        {pendente
          ? `Seu pagamento está sendo processado. Assim que for aprovado, o presente chega a ${evento.nomesAnfitrioes}.`
          : "Seu presente foi recebido com muito carinho."}
      </p>
      <p className={`${s.assinatura} ${s.obrigadoAssinatura}`}>{evento.nomesAnfitrioes}</p>
      <div className={`${s.botoes} ${s.obrigadoBotoes}`}>
        <Link href={`/${evento.slug}`} className={`${s.botao} ${s.cheio}`}>
          <span>Voltar ao convite</span>
        </Link>
      </div>
    </main>
  );
}

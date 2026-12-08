import Link from "next/link";
import { brl } from "@/lib/formato";
import type { PropsObrigado } from "../tipos";
import "./fontes";
import s from "./tema.module.css";

export default function Obrigado({ evento, status, pagamento }: PropsObrigado) {
  const pendente = status === "pendente";

  return (
    <main className={`${s.convite} ${s.obrigado}`}>
      <h1 className={s.obrigadoTitulo}>Obrigado!</h1>

      <p className={`${s.caps} ${s.obrigadoTexto}`}>
        {pagamento
          ? `Seu presente foi registrado. ${evento.nomesAnfitrioes} confere o recebimento e já fica sabendo que foi você.`
          : pendente
            ? `Seu pagamento está sendo processado. Assim que for aprovado, o presente chega a ${evento.nomesAnfitrioes}.`
            : "Seu presente foi recebido com muito carinho."}
      </p>

      {pagamento && (
        <div className={s.obrigadoResumo}>
          <div className={s.resumo}>
            <div className={s.resumoLinha}>
              <span>Presente</span>
              <b>{pagamento.presenteNome}</b>
            </div>
            <div className={s.resumoLinha}>
              <span>Valor</span>
              <b>{brl(pagamento.valor)}</b>
            </div>
            <div className={s.resumoLinha}>
              <span>{pagamento.metodo === "pix" ? "Pix" : "Cartão"}</span>
              <b>{pagamento.txid}</b>
            </div>
          </div>
          <p className={s.notaTaxa}>
            Guarde este código: é por ele que {evento.nomesAnfitrioes} encontra o seu presente.
          </p>
        </div>
      )}

      <p className={`${s.assinatura} ${s.obrigadoAssinatura}`}>{evento.nomesAnfitrioes}</p>

      <div className={`${s.botoes} ${s.obrigadoBotoes}`}>
        <Link href={`/${evento.slug}`} className={`${s.botao} ${s.cheio}`}>
          <span>Voltar ao convite</span>
        </Link>
      </div>
    </main>
  );
}

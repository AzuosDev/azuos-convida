import Link from "next/link";
import { brl } from "@/lib/formato";
import type { DefinicaoTema, PropsObrigado } from "../tipos";
import { variaveisDoTema } from "./estilo";
import "./fontes";
import s from "./tema.module.css";

/**
 * Fim do caminho do presente, com a situação de verdade.
 *
 * O texto sai do REGISTRO (lido do banco pela página), não do que vem na URL:
 * no Pix direto e no link de cartão o presente nasce "informado" e quem
 * confirma é o anfitrião; no Mercado Pago nasce "pendente" e o webhook o
 * confirma sozinho, em geral em segundos.
 */
export default function Obrigado({
  evento,
  status,
  pagamento,
  tema,
}: PropsObrigado & { tema: DefinicaoTema }) {
  const caixa = tema.estiloNome === "caixa";
  const pendente = pagamento ? pagamento.status === "pendente" : status === "pendente";
  const confirmado = pagamento?.status === "confirmado";
  const cancelado = pagamento?.status === "cancelado";

  const titulo = cancelado ? "Quase!" : "Obrigado!";

  const texto = cancelado
    ? "O pagamento não foi concluído. Você pode escolher o presente de novo quando quiser."
    : confirmado
      ? `Presente confirmado! ${evento.nomesAnfitrioes} já recebeu — e já sabe que foi você.`
      : pendente
        ? `Estamos confirmando o seu pagamento. Assim que ele for aprovado, o presente chega a ${evento.nomesAnfitrioes}.`
        : pagamento
          ? `Seu presente foi registrado. ${evento.nomesAnfitrioes} confere o recebimento e já fica sabendo que foi você.`
          : "Seu presente foi recebido com muito carinho.";

  return (
    <main className={`${s.convite} ${s.obrigado}`} style={variaveisDoTema(tema)}>
      <h1 className={`${s.obrigadoTitulo} ${caixa ? s.obrigadoTituloCaixa : ""}`}>{titulo}</h1>

      <p className={`${s.caps} ${s.obrigadoTexto}`}>{texto}</p>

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

          {pendente ? (
            <p className={s.notaTaxa}>
              Esta página mostra a situação atual: atualize em alguns instantes para ver a
              confirmação. Guarde o código acima.
            </p>
          ) : (
            <p className={s.notaTaxa}>
              Guarde este código: é por ele que {evento.nomesAnfitrioes} encontra o seu presente.
            </p>
          )}
        </div>
      )}

      <p className={`${s.assinatura} ${s.obrigadoAssinatura} ${caixa ? s.assinaturaCaixa : ""}`}>
        {evento.nomesAnfitrioes}
      </p>

      <div className={`${s.botoes} ${s.obrigadoBotoes}`}>
        {pendente && pagamento && (
          <a
            className={`${s.botao} ${s.cheio}`}
            href={`/${evento.slug}/obrigado?p=${pagamento.id}`}
          >
            <span>Atualizar a situação</span>
          </a>
        )}

        {cancelado && (
          <Link href={`/${evento.slug}/presentes`} className={`${s.botao} ${s.cheio}`}>
            <span>Ver a lista de presentes</span>
          </Link>
        )}

        <Link
          href={`/${evento.slug}`}
          className={`${s.botao} ${pendente || cancelado ? "" : s.cheio}`}
        >
          <span>Voltar ao convite</span>
        </Link>
      </div>
    </main>
  );
}

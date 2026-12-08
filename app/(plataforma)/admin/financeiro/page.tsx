// Financeiro da Azuos: receita da publicação por mês e por plano.
// A fonte é o model Cobranca — uma linha por pedido, nada é apagado.
import type { Metadata } from "next";
import BarraTopoAdmin from "@/components/admin/BarraTopoAdmin";
import s from "@/components/admin/admin.module.css";
import pa from "@/components/painel/painel.module.css";
import Icone from "@/components/plataforma/Icone";
import RodapeAzuos from "@/components/plataforma/RodapeAzuos";
import { exigirAdmin } from "@/lib/admin";
import { resumoFinanceiro } from "@/lib/adminDados";
import { brl } from "@/lib/formato";

export const metadata: Metadata = { title: "Financeiro — Admin", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function PaginaFinanceiro() {
  const admin = await exigirAdmin();
  const dados = await resumoFinanceiro(12);

  // Escala do gráfico: o melhor mês do período vira 100% da altura.
  const maior = Math.max(1, ...dados.porMes.map((m) => m.total));
  const altura = (valor: number) => `${Math.round((valor / maior) * 100)}%`;

  return (
    <>
      <BarraTopoAdmin secao="financeiro" nome={(admin.nome || admin.email).split(" ")[0]} />

      <main className={`${pa.folha} ${pa.folhaLarga}`}>
        <div className={pa.cabecalhoPagina}>
          <div>
            <h1 className={`${pa.titulo} ${pa.tituloMedio}`}>Financeiro</h1>
            <p className={pa.subtitulo}>
              O que a Azuos recebeu para publicar convites. Presentes pagos pelos convidados são
              outra conta — vão direto para o Mercado Pago do anfitrião.
            </p>
          </div>
          <span className={pa.espaco} />
          <a href="/api/admin/financeiro/csv" className={`${pa.botao} ${pa.secundario} ${pa.pequeno}`}>
            <Icone nome="grafico" />
            Exportar CSV
          </a>
        </div>

        <div className={s.numeros}>
          <div className={`${s.numero} ${s.numeroDestaque}`}>
            <span className={s.numeroValor}>{brl(dados.receitaTotal)}</span>
            <span className={s.numeroRotulo}>Receita confirmada</span>
            <span className={s.numeroNota}>
              {dados.pedidosPagos} pedido{dados.pedidosPagos === 1 ? "" : "s"} pago
              {dados.pedidosPagos === 1 ? "" : "s"}
            </span>
          </div>
          <div className={s.numero}>
            <span className={s.numeroValor}>{brl(dados.receitaMes)}</span>
            <span className={s.numeroRotulo}>Este mês</span>
          </div>
          <div className={s.numero}>
            <span className={s.numeroValor}>{brl(dados.valorAguardando)}</span>
            <span className={s.numeroRotulo}>Na fila</span>
            <span className={s.numeroNota}>
              {dados.pedidosAguardando} pedido{dados.pedidosAguardando === 1 ? "" : "s"} aguardando
              pagamento
            </span>
          </div>
          <div className={s.numero}>
            <span className={s.numeroValor}>{dados.cortesias}</span>
            <span className={s.numeroRotulo}>Cortesias e grátis</span>
            <span className={s.numeroNota}>Publicados sem cobrança</span>
          </div>
        </div>

        <div className={s.secao}>
          <div className={s.secaoTopo}>
            <h2 className={s.secaoNome}>Receita por mês</h2>
            <span className={s.contagem}>últimos 12 meses</span>
          </div>
          <div className={s.grafico}>
            <div className={s.barras}>
              {dados.porMes.map((mes) => (
                <div key={mes.chave} className={s.mes}>
                  <span className={s.par}>
                    <i
                      className={s.barra}
                      style={{ height: altura(mes.total) }}
                      title={`${brl(mes.total)} em ${mes.rotulo} (${mes.pedidos} pedido(s))`}
                    />
                  </span>
                  <span className={s.mesRotulo}>{mes.rotulo}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className={s.secao}>
          <div className={s.secaoTopo}>
            <h2 className={s.secaoNome}>Receita por plano</h2>
          </div>
          {dados.porPlano.length === 0 ? (
            <p className={pa.vazio}>Nenhum pagamento confirmado ainda.</p>
          ) : (
            <div className={s.lista}>
              {dados.porPlano.map((plano) => (
                <div key={plano.plano} className={s.item}>
                  <span className={s.itemNome}>{plano.nome}</span>
                  <span className={s.itemMeta}>
                    {plano.pedidos} pedido{plano.pedidos === 1 ? "" : "s"}
                  </span>
                  <span className={s.itemEtiquetas} />
                  <span className={s.itemAcoes}>
                    <b>{brl(plano.total)}</b>
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      <RodapeAzuos />
    </>
  );
}

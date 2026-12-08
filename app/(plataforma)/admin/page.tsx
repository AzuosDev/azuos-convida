// Visão geral do admin: números da plataforma e crescimento por mês.
import type { Metadata } from "next";
import Link from "next/link";
import BarraTopoAdmin from "@/components/admin/BarraTopoAdmin";
import s from "@/components/admin/admin.module.css";
import pa from "@/components/painel/painel.module.css";
import Icone from "@/components/plataforma/Icone";
import RodapeAzuos from "@/components/plataforma/RodapeAzuos";
import { exigirAdmin } from "@/lib/admin";
import { cadastrosPorMes, resumoAdmin } from "@/lib/adminDados";
import { brl } from "@/lib/formato";
import { listarPlanos, textoPreco } from "@/lib/planos";

export const metadata: Metadata = { title: "Admin — Azuos Convida", robots: { index: false } };
export const dynamic = "force-dynamic";

function Numero({
  valor,
  rotulo,
  nota,
  destaque,
  vago,
}: {
  valor: string;
  rotulo: string;
  nota?: string;
  destaque?: boolean;
  vago?: boolean;
}) {
  return (
    <div
      className={`${s.numero} ${destaque ? s.numeroDestaque : ""} ${vago ? s.numeroVago : ""}`}
    >
      <span className={s.numeroValor}>{valor}</span>
      <span className={s.numeroRotulo}>{rotulo}</span>
      {nota && <span className={s.numeroNota}>{nota}</span>}
    </div>
  );
}

export default async function PaginaAdmin() {
  const admin = await exigirAdmin();
  const [resumo, meses, planos] = await Promise.all([
    resumoAdmin(),
    cadastrosPorMes(12),
    listarPlanos(),
  ]);

  // Escala do gráfico: o maior valor do período vira 100% da altura.
  const maior = Math.max(1, ...meses.map((m) => Math.max(m.usuarios, m.eventos)));
  const altura = (valor: number) => `${Math.round((valor / maior) * 100)}%`;

  return (
    <>
      <BarraTopoAdmin secao="geral" nome={(admin.nome || admin.email).split(" ")[0]} />

      <main className={`${pa.folha} ${pa.folhaLarga}`}>
        <div className={pa.cabecalhoPagina}>
          <div>
            <h1 className={`${pa.titulo} ${pa.tituloMedio}`}>Visão geral</h1>
            <p className={pa.subtitulo}>Como está a plataforma hoje.</p>
          </div>
        </div>

        <div className={s.numeros}>
          <Numero valor={String(resumo.anfitrioes)} rotulo="Anfitriões cadastrados" destaque
            nota={resumo.anfitrioesBloqueados ? `${resumo.anfitrioesBloqueados} bloqueado(s)` : undefined} />
          <Numero valor={String(resumo.eventos)} rotulo="Festas criadas"
            nota={`${resumo.publicados} publicadas · ${resumo.rascunhos} em rascunho`} />
          <Numero valor={String(resumo.presentes)} rotulo="Presentes nas listas" />
          <Numero valor={brl(resumo.valorEmListas)} rotulo="Valor somado das listas"
            nota="O que os anfitriões pedem, não o que já entrou" />
        </div>

        <div className={s.secao}>
          <div className={s.secaoTopo}>
            <h2 className={s.secaoNome}>Cadastros e festas por mês</h2>
            <span className={s.contagem}>últimos 12 meses</span>
          </div>

          <div className={s.grafico}>
            <div className={s.legendaGrafico}>
              <span>
                <i className={`${s.ponto} ${s.pontoUm}`} /> Anfitriões
              </span>
              <span>
                <i className={`${s.ponto} ${s.pontoDois}`} /> Festas
              </span>
            </div>

            <div className={s.barras}>
              {meses.map((mes) => (
                <div key={mes.chave} className={s.mes}>
                  <span className={s.par}>
                    <i
                      className={s.barra}
                      style={{ height: altura(mes.usuarios) }}
                      title={`${mes.usuarios} anfitrião(ões) em ${mes.rotulo}`}
                    />
                    <i
                      className={`${s.barra} ${s.barraDois}`}
                      style={{ height: altura(mes.eventos) }}
                      title={`${mes.eventos} festa(s) em ${mes.rotulo}`}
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
            <h2 className={s.secaoNome}>Presenças e presentes pagos</h2>
          </div>
          <div className={s.numeros}>
            <Numero valor="—" rotulo="Confirmações de presença" vago nota="Hoje o RSVP sai pelo WhatsApp" />
            <Numero valor="—" rotulo="Presentes confirmados" vago nota="Entra com os webhooks do Mercado Pago" />
            <Numero valor="—" rotulo="Valor total movimentado" vago nota="Entra com os webhooks do Mercado Pago" />
            <Numero valor={String(resumo.eventosBloqueados)} rotulo="Festas bloqueadas" />
          </div>
          <p className={pa.notaRoxa}>
            Presença e pagamento ainda não são gravados no banco: a confirmação acontece no WhatsApp
            do anfitrião e o Mercado Pago entra na Fase 3. Quando os webhooks estiverem no ar, estes
            três números passam a contar sozinhos.
          </p>
        </div>

        <div className={s.secao}>
          <div className={s.secaoTopo}>
            <h2 className={s.secaoNome}>Planos no ar</h2>
            <Link href="/admin/planos" className={pa.textual}>
              Editar planos e preços
            </Link>
          </div>
          <div className={s.lista}>
            {planos.map((plano) => (
              <div key={plano.chave} className={s.item}>
                <span className={s.itemNome}>{plano.nome}</span>
                <span className={s.itemMeta}>
                  {plano.preco === null || plano.preco === 0
                    ? textoPreco(plano.preco)
                    : `${textoPreco(plano.preco)} por evento`}{" "}
                  · taxa {plano.taxaPercentual}%
                </span>
                <span className={s.itemEtiquetas}>
                  <span className={pa.chip}>
                    {plano.limites.presentes === null
                      ? "presentes ilimitados"
                      : `até ${plano.limites.presentes} presentes`}
                  </span>
                </span>
                <span className={s.itemAcoes}>
                  {plano.ativo ? (
                    <span className={`${pa.chip} ${pa.chipRoxo}`}>
                      <Icone nome="check" /> no ar
                    </span>
                  ) : (
                    <span className={pa.etiqueta}>fora do ar</span>
                  )}
                </span>
              </div>
            ))}
          </div>
        </div>
      </main>

      <RodapeAzuos />
    </>
  );
}

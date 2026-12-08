// Detalhes de uma conta: dados, plano, bloqueio e as festas dela.
import { isValidObjectId } from "mongoose";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import AcoesAnfitriao from "@/components/admin/AcoesAnfitriao";
import AcoesEvento from "@/components/admin/AcoesEvento";
import BarraTopoAdmin from "@/components/admin/BarraTopoAdmin";
import VerComoAnfitriao from "@/components/admin/VerComoAnfitriao";
import s from "@/components/admin/admin.module.css";
import pa from "@/components/painel/painel.module.css";
import Icone from "@/components/plataforma/Icone";
import RodapeAzuos from "@/components/plataforma/RodapeAzuos";
import { exigirAdmin } from "@/lib/admin";
import { conectar } from "@/lib/db";
import { dataCurta, dataLonga, listarNomes } from "@/lib/formato";
import { chaveDoPlanoDaConta, buscarPlano } from "@/lib/planos";
import { ROTULO_STATUS, situacaoDoEvento } from "@/lib/publicacao";
import { linkWhatsapp, telefoneExibicao } from "@/lib/telefone";
import { ehTipoEvento, TIPOS } from "@/lib/tiposEvento";
import Evento from "@/models/Evento";
import Presente from "@/models/Presente";
import Usuario from "@/models/Usuario";

export const metadata: Metadata = { title: "Anfitrião — Admin", robots: { index: false } };
export const dynamic = "force-dynamic";

/** Date -> "2026-12-31" para o <input type="date">. */
function paraInputData(valor: Date | null | undefined) {
  if (!valor) return "";
  const d = new Date(valor);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10);
}

export default async function PaginaAnfitriao({ params }: { params: { id: string } }) {
  const admin = await exigirAdmin();
  if (!isValidObjectId(params.id)) notFound();

  await conectar();
  const conta = await Usuario.findById(params.id).lean();
  if (!conta) notFound();

  const eventos = await Evento.find({ anfitriaoId: conta._id }).sort({ createdAt: -1 }).lean();
  const presentes = new Map<string, number>();
  if (eventos.length) {
    const totais = await Presente.aggregate<{ _id: unknown; total: number }>([
      { $match: { eventoId: { $in: eventos.map((e) => e._id) } } },
      { $group: { _id: "$eventoId", total: { $sum: 1 } } },
    ]);
    for (const t of totais) presentes.set(String(t._id), t.total);
  }

  const plano = conta.plano === "pro" ? "pro" : "gratis";
  const configPlano = await buscarPlano(chaveDoPlanoDaConta(plano));

  return (
    <>
      <BarraTopoAdmin secao="anfitrioes" nome={(admin.nome || admin.email).split(" ")[0]} />

      <main className={`${pa.folha} ${pa.folhaLarga}`}>
        <Link href="/admin/anfitrioes" className={pa.textual}>
          <Icone nome="esquerda" /> Todos os anfitriões
        </Link>

        <div className={pa.cabecalhoPagina}>
          <div>
            <h1 className={`${pa.titulo} ${pa.tituloMedio}`}>
              {String(conta.nome ?? "") || "(sem nome)"}
            </h1>
            <p className={pa.subtitulo}>
              {String(conta.email)}
              {conta.telefone ? ` · ${telefoneExibicao(String(conta.telefone))}` : ""} · conta
              criada em {conta.createdAt ? dataLonga(new Date(conta.createdAt)) : "—"}
            </p>
            {conta.telefone && (
              <a
                className={`${pa.botao} ${pa.fantasma} ${pa.pequeno}`}
                href={linkWhatsapp(String(conta.telefone))}
                target="_blank"
                rel="noopener"
              >
                <Icone nome="zap" />
                Abrir conversa no WhatsApp
              </a>
            )}
          </div>
        </div>

        <div className={s.itemEtiquetas}>
          <span className={`${pa.chip} ${plano === "pro" ? pa.chipRoxo : ""}`}>
            plano {plano === "pro" ? "Pro" : "Grátis"}
          </span>
          {conta.planoValidade && (
            <span className={pa.chip}>vale até {dataCurta(new Date(conta.planoValidade))}</span>
          )}
          {conta.papel === "admin" && (
            <span className={`${pa.chip} ${pa.chipRoxo}`}>
              <Icone nome="escudo" /> admin
            </span>
          )}
          {(conta.provedores ?? []).map((p) => (
            <span key={String(p)} className={pa.chip}>
              entra por {String(p) === "google" ? "Google" : "e-mail e senha"}
            </span>
          ))}
          {conta.bloqueado && <span className={pa.etiqueta}>conta bloqueada</span>}
        </div>

        <div className={pa.duas}>
          <AcoesAnfitriao
            usuarioId={String(conta._id)}
            plano={plano}
            planoValidade={paraInputData(conta.planoValidade)}
            bloqueado={Boolean(conta.bloqueado)}
            motivoBloqueio={String(conta.motivoBloqueio ?? "")}
          />

          <div className={s.formPlano}>
            <div className={s.formPlanoTopo}>
              <Icone nome="escudo" />
              <span className={s.chaveePlano}>Limites valendo hoje</span>
            </div>
            <p className={s.ajudaCampo}>
              Vêm do plano <b>{configPlano.nome}</b> em Planos e preços.
            </p>
            <div className={s.itemEtiquetas}>
              <span className={pa.chip}>
                {configPlano.limites.eventosAtivos === null
                  ? "festas publicadas ilimitadas"
                  : `${configPlano.limites.eventosAtivos} festa(s) publicada(s) por vez`}
              </span>
              <span className={pa.chip}>
                {configPlano.limites.presentes === null
                  ? "presentes ilimitados"
                  : `até ${configPlano.limites.presentes} presentes`}
              </span>
              <span className={pa.chip}>
                {configPlano.limites.temas === null
                  ? "todos os temas"
                  : `${configPlano.limites.temas} tema(s)`}
              </span>
              <span className={pa.chip}>
                {configPlano.limites.cotas ? "cotas liberadas" : "sem cotas"}
              </span>
              <span className={pa.chip}>taxa {configPlano.taxaPercentual}%</span>
            </div>
          </div>
        </div>

        <div className={s.secao}>
          <div className={s.secaoTopo}>
            <h2 className={s.secaoNome}>Festas desta conta</h2>
            <span className={s.contagem}>{eventos.length} no total</span>
          </div>

          {eventos.length === 0 ? (
            <p className={pa.vazio}>Esta conta ainda não criou nenhuma festa.</p>
          ) : (
            <div className={s.lista}>
              {eventos.map((evento) => {
                const id = String(evento._id);
                const tipo = ehTipoEvento(evento.tipo) ? evento.tipo : "festa";
                const bloqueado = Boolean(evento.bloqueado);
                const situacao = situacaoDoEvento(evento as Record<string, any>);
                const noAr = situacao === "publicado" && !bloqueado;
                return (
                  <div key={id} className={`${s.item} ${bloqueado ? s.itemBloqueado : ""}`}>
                    <div>
                      <div className={s.itemNome}>
                        {listarNomes((evento.anfitrioes ?? []).map(String)) ||
                          String(evento.titulo ?? "") ||
                          "(sem nomes)"}
                      </div>
                      <div className={s.itemMeta}>/{String(evento.slug)}</div>
                    </div>
                    <div className={s.itemMeta}>
                      {TIPOS[tipo].rotulo} ·{" "}
                      {evento.data ? dataCurta(new Date(evento.data)) : "sem data"} ·{" "}
                      {presentes.get(id) ?? 0} presente(s)
                    </div>
                    <div className={s.itemEtiquetas}>
                      {bloqueado ? (
                        <span className={pa.etiqueta}>bloqueada</span>
                      ) : noAr ? (
                        <span className={`${pa.chip} ${pa.chipRoxo}`}>
                          <Icone nome="check" /> publicada
                        </span>
                      ) : (
                        <span className={pa.chip}>{ROTULO_STATUS[situacao]}</span>
                      )}
                    </div>
                    <div className={s.itemAcoes}>
                      <VerComoAnfitriao eventoId={id} />
                      <AcoesEvento
                        eventoId={id}
                        publicado={noAr}
                        bloqueado={bloqueado}
                        expirado={situacao === "expirado"}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>

      <RodapeAzuos />
    </>
  );
}

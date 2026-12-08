import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import s from "@/components/painel/painel.module.css";
import { conectar } from "@/lib/db";
import { dataCurta, listarNomes } from "@/lib/formato";
import { usuarioDaSessao } from "@/lib/painel";
import type { EventoResumo } from "@/lib/tipos";
import { ehTipoEvento, TIPOS } from "@/lib/tiposEvento";
import Evento from "@/models/Evento";
import Presente from "@/models/Presente";

export const metadata: Metadata = { title: "Meus eventos — Azuos Convida" };

export default async function PaginaPainel() {
  const usuario = await usuarioDaSessao();
  if (!usuario) redirect("/entrar");

  await conectar();
  const docs = await Evento.find({ anfitriaoId: usuario.id }).sort({ createdAt: -1 }).lean();

  const contagem = new Map<string, number>();
  if (docs.length) {
    const totais = await Presente.aggregate<{ _id: unknown; total: number }>([
      { $match: { eventoId: { $in: docs.map((d) => d._id) } } },
      { $group: { _id: "$eventoId", total: { $sum: 1 } } },
    ]);
    for (const t of totais) contagem.set(String(t._id), t.total);
  }

  const eventos: EventoResumo[] = docs.map((doc) => {
    const tipo = ehTipoEvento(doc.tipo) ? doc.tipo : "festa";
    const anfitrioes = (doc.anfitrioes ?? []).map(String);
    return {
      id: String(doc._id),
      slug: String(doc.slug),
      tipo,
      rotuloTipo: TIPOS[tipo].rotulo,
      titulo: String(doc.titulo ?? ""),
      nomesAnfitrioes: listarNomes(anfitrioes) || "Sem nomes ainda",
      publicado: Boolean(doc.publicado),
      dataCurta: doc.data ? dataCurta(new Date(doc.data)) : "",
      totalPresentes: contagem.get(String(doc._id)) ?? 0,
    };
  });

  return (
    <main className={s.conteudo}>
      <div>
        <h1 className={s.titulo}>Meus eventos</h1>
        <p className={s.subtitulo}>
          {eventos.length
            ? "Toque em um evento para editar, ver os presentes e compartilhar o link."
            : "Crie seu primeiro convite em poucos minutos."}
        </p>
      </div>

      <Link href="/painel/eventos/novo" className={s.botao}>
        <span>Novo evento</span>
      </Link>

      {eventos.length === 0 ? (
        <p className={s.vazio}>
          Você ainda não tem eventos.
          <br />
          Comece escolhendo o tipo: casamento, aniversário, chá de bebê, chá de panela, formatura ou
          festa.
        </p>
      ) : (
        <div className={s.campos}>
          {eventos.map((evento) => (
            <Link key={evento.id} href={`/painel/eventos/${evento.id}`} className={s.cartao}>
              <div className={s.cartaoTopo}>
                <div>
                  <div className={s.cartaoNome}>{evento.nomesAnfitrioes}</div>
                  <div className={s.cartaoInfo}>
                    {evento.rotuloTipo}
                    {evento.dataCurta ? ` · ${evento.dataCurta}` : ""}
                    <br />
                    /{evento.slug} · {evento.totalPresentes}{" "}
                    {evento.totalPresentes === 1 ? "presente" : "presentes"}
                  </div>
                </div>
                <span className={`${s.etiqueta} ${evento.publicado ? s.publicado : ""}`}>
                  {evento.publicado ? "Publicado" : "Rascunho"}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}

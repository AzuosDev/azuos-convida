import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import BarraTopoPainel from "@/components/painel/BarraTopoPainel";
import CartaoEvento from "@/components/painel/CartaoEvento";
import s from "@/components/painel/painel.module.css";
import Icone from "@/components/plataforma/Icone";
import RodapeAzuos from "@/components/plataforma/RodapeAzuos";
import { conectar } from "@/lib/db";
import { contagemDias, dataCurta, dataLonga, listarNomes } from "@/lib/formato";
import { usuarioDaSessao } from "@/lib/painel";
import { ROTULO_STATUS, situacaoDoEvento } from "@/lib/publicacao";
import type { EventoResumo } from "@/lib/tipos";
import { ehTipoEvento, TIPOS } from "@/lib/tiposEvento";
import Evento from "@/models/Evento";
import Presente from "@/models/Presente";

export const metadata: Metadata = { title: "Minhas festas — Azuos Convida" };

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
    const data = doc.data ? new Date(doc.data) : null;
    const fotos = [doc.fotos?.topo, doc.fotos?.meio, doc.fotos?.final].filter(Boolean);
    const status = situacaoDoEvento(doc as Record<string, any>);
    return {
      id: String(doc._id),
      slug: String(doc.slug),
      tipo,
      rotuloTipo: TIPOS[tipo].rotulo,
      tema: String(doc.tema ?? ""),
      titulo: String(doc.titulo ?? ""),
      nomesAnfitrioes: listarNomes(anfitrioes) || "Sem nomes ainda",
      publicado: status === "publicado" && !doc.bloqueado,
      status,
      rotuloStatus: ROTULO_STATUS[status],
      dataCurta: data ? dataCurta(data) : "",
      dataLonga: data ? dataLonga(data) : "",
      contagem: data ? contagemDias(data) : "",
      fotoTopo: String(doc.fotos?.topo ?? ""),
      totalFotos: fotos.length,
      totalPresentes: contagem.get(String(doc._id)) ?? 0,
    };
  });

  // Aviso de "entrou no ar": aparece nos primeiros três dias depois que a Azuos
  // confirmou o pagamento, para o anfitrião não perder a notícia.
  const recemPublicados = docs.filter((doc) => {
    if (!doc.publicadoEm || doc.bloqueado) return false;
    const quando = new Date(doc.publicadoEm as unknown as string).getTime();
    return Date.now() - quando < 3 * 86400000 && situacaoDoEvento(doc as Record<string, any>) === "publicado";
  });

  const pedidosAbertos = eventos.filter((e) => e.status === "aguardando_pagamento");

  const primeiroNome = (usuario.nome || usuario.email).split(" ")[0];

  return (
    <>
      <BarraTopoPainel nome={primeiroNome} admin={usuario.papel === "admin"} />

      <main className={`${s.folha} ${s.folhaLarga}`}>
        <div className={s.cabecalhoPagina}>
          <div>
            <h1 className={`${s.titulo} ${s.tituloMedio}`}>Minhas festas</h1>
            <p className={s.subtitulo}>
              {eventos.length
                ? "Abra uma festa para editar o convite, mexer na lista de presentes e compartilhar o link."
                : "Crie seu primeiro convite em poucos minutos."}
            </p>
          </div>
          <span className={s.espaco} />
          <Link href="/painel/eventos/novo" className={`${s.botao} ${s.soDesktop}`}>
            <Icone nome="mais" />
            Nova festa
          </Link>
        </div>

        {recemPublicados.map((doc) => (
          <p className={s.sucesso} key={String(doc._id)}>
            <b>Convite no ar!</b> {listarNomes((doc.anfitrioes ?? []).map(String)) || "Sua festa"} já
            pode ser compartilhado.{" "}
            <Link className={s.textual} href={`/painel/eventos/${String(doc._id)}?aba=compartilhar`}>
              Pegar o link
            </Link>
          </p>
        ))}

        {pedidosAbertos.map((evento) => (
          <p className={s.aviso} key={evento.id}>
            <b>Pedido de publicação em aberto</b> para {evento.nomesAnfitrioes}. Pague o Pix e mande
            o comprovante para o convite entrar no ar.{" "}
            <Link className={s.textual} href={`/painel/eventos/${evento.id}/publicar`}>
              Ver pedido
            </Link>
          </p>
        ))}

        {eventos.length === 0 ? (
          <>
            <p className={s.vazio}>
              Você ainda não tem nenhuma festa aqui.
              <br />
              Comece escolhendo o tipo: casamento, aniversário, chá de bebê, chá de panela,
              formatura ou festa.
            </p>
            <Link href="/painel/eventos/novo" className={s.botao}>
              <Icone nome="mais" />
              Criar minha primeira festa
            </Link>
          </>
        ) : (
          <div className={s.grade}>
            {eventos.map((evento) => (
              <CartaoEvento key={evento.id} evento={evento} />
            ))}

            <Link href="/painel/eventos/novo" className={s.cartaoNovo}>
              <span>
                <span className={s.circulo}>
                  <Icone nome="mais" />
                </span>
                <span className={s.rotulo}>Nova festa</span>
                <em>Casamento, aniversário, chá, formatura…</em>
              </span>
            </Link>
          </div>
        )}
      </main>

      <RodapeAzuos />
    </>
  );
}

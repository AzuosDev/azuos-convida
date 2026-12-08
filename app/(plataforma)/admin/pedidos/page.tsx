// Pedidos de publicação aguardando pagamento.
// É a fila de trabalho da Azuos nesta fase: o anfitrião pagou no Pix e mandou
// o comprovante no WhatsApp; aqui o admin confere e publica.
import type { Metadata } from "next";
import Link from "next/link";
import AcoesPedido from "@/components/admin/AcoesPedido";
import BarraTopoAdmin from "@/components/admin/BarraTopoAdmin";
import s from "@/components/admin/admin.module.css";
import pa from "@/components/painel/painel.module.css";
import Icone from "@/components/plataforma/Icone";
import RodapeAzuos from "@/components/plataforma/RodapeAzuos";
import { exigirAdmin } from "@/lib/admin";
import { escaparRegex } from "@/lib/adminDados";
import { lerConfigGeral } from "@/lib/configGeral";
import { conectar } from "@/lib/db";
import { brl, dataCurta, listarNomes } from "@/lib/formato";
import { mensagemAdminParaAnfitriao } from "@/lib/publicacao";
import { linkWhatsapp, telefoneExibicao } from "@/lib/telefone";
import { ehTipoEvento, TIPOS } from "@/lib/tiposEvento";
import Evento from "@/models/Evento";
import Usuario from "@/models/Usuario";

export const metadata: Metadata = { title: "Pedidos de publicação — Admin", robots: { index: false } };
export const dynamic = "force-dynamic";

type Busca = { busca?: string };

export default async function PaginaPedidos({ searchParams }: { searchParams: Busca }) {
  const admin = await exigirAdmin();
  const busca = String(searchParams.busca ?? "").trim();

  await conectar();
  const config = await lerConfigGeral();

  const filtro: Record<string, unknown> = { statusPublicacao: "aguardando_pagamento" };
  if (busca) {
    const r = new RegExp(escaparRegex(busca), "i");
    filtro.$or = [{ codigoPedido: r }, { slug: r }, { titulo: r }, { anfitrioes: r }];
  }

  const docs = await Evento.find(filtro).sort({ solicitadoEm: 1 }).limit(100).lean();

  // Dono de cada pedido, numa consulta só — o WhatsApp dele é o canal da Azuos.
  const donos = new Map<string, { nome: string; email: string; telefone: string }>();
  const ids = docs.map((d) => String(d.anfitriaoId ?? "")).filter(Boolean);
  if (ids.length) {
    const contas = await Usuario.find({ _id: { $in: ids } }).select("nome email telefone").lean();
    for (const c of contas)
      donos.set(String(c._id), {
        nome: String(c.nome ?? ""),
        email: String(c.email),
        telefone: String(c.telefone ?? ""),
      });
  }

  return (
    <>
      <BarraTopoAdmin secao="pedidos" nome={(admin.nome || admin.email).split(" ")[0]} />

      <main className={`${pa.folha} ${pa.folhaLarga}`}>
        <div className={pa.cabecalhoPagina}>
          <div>
            <h1 className={`${pa.titulo} ${pa.tituloMedio}`}>Pedidos de publicação</h1>
            <p className={pa.subtitulo}>
              {docs.length} pedido{docs.length === 1 ? "" : "s"} aguardando pagamento. O combinado
              com o cliente é publicar em até {config.prazoPublicacaoHoras} horas depois da
              confirmação.
            </p>
          </div>
        </div>

        <form className={s.filtros} method="get">
          <label className={pa.campo}>
            <span className={pa.rotulo}>Buscar por código ou nome</span>
            <input type="search" name="busca" defaultValue={busca} placeholder="ex: AZ-4F7K" />
          </label>
          <button type="submit" className={`${pa.botao} ${pa.secundario} ${pa.pequeno}`}>
            Buscar
          </button>
        </form>

        {docs.length === 0 ? (
          <p className={pa.vazio}>
            {busca
              ? "Nenhum pedido com esse código ou nome."
              : "Nenhum pedido esperando. Tudo em ordem por aqui."}
          </p>
        ) : (
          <div className={s.lista}>
            {docs.map((evento) => {
              const id = String(evento._id);
              const tipo = ehTipoEvento(evento.tipo) ? evento.tipo : "festa";
              const nomes =
                listarNomes((evento.anfitrioes ?? []).map(String)) ||
                String(evento.titulo ?? "") ||
                "(sem nomes)";
              const dono = donos.get(String(evento.anfitriaoId));
              const codigo = String(evento.codigoPedido || "");
              const zap = linkWhatsapp(
                dono?.telefone ?? "",
                mensagemAdminParaAnfitriao({ nome: dono?.nome ?? "", codigoPedido: codigo, titulo: nomes })
              );

              return (
                <div key={id} className={s.item}>
                  <div>
                    <div className={s.itemNome}>
                      <span className={`${pa.chip} ${pa.chipRoxo}`}>{codigo || "sem código"}</span>{" "}
                      {nomes}
                    </div>
                    <div className={s.itemMeta}>
                      /{String(evento.slug)} · {TIPOS[tipo].rotulo} ·{" "}
                      {evento.data ? dataCurta(new Date(evento.data)) : "sem data"} ·{" "}
                      {String(evento.planoContratado ?? "—")} · <b>{brl(Number(evento.valor ?? 0))}</b>
                    </div>
                  </div>

                  <div className={s.itemMeta}>
                    {dono ? (
                      <Link href={`/admin/anfitrioes/${String(evento.anfitriaoId)}`} className={pa.link}>
                        {dono.nome || dono.email}
                      </Link>
                    ) : (
                      "sem anfitrião"
                    )}
                    <br />
                    {dono?.telefone ? telefoneExibicao(dono.telefone) : "sem WhatsApp cadastrado"}
                    <br />
                    pedido em{" "}
                    {evento.solicitadoEm ? dataCurta(new Date(evento.solicitadoEm)) : "—"}
                  </div>

                  <div className={s.itemEtiquetas}>
                    <span className={pa.etiqueta}>
                      <Icone nome="relogio" /> aguardando
                    </span>
                  </div>

                  <div className={s.itemAcoes}>
                    <a
                      href={`/previa/${id}`}
                      target="_blank"
                      rel="noopener"
                      className={`${pa.botao} ${pa.fantasma} ${pa.pequeno}`}
                    >
                      <Icone nome="olho" />
                      Ver convite
                    </a>
                    <AcoesPedido eventoId={id} codigoPedido={codigo} zapAnfitriao={zap} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <RodapeAzuos />
    </>
  );
}

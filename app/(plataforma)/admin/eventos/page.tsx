// Lista de eventos, com busca por nome/slug e filtros de tipo, status e plano.
import type { Metadata } from "next";
import Link from "next/link";
import AcoesEvento from "@/components/admin/AcoesEvento";
import BarraTopoAdmin from "@/components/admin/BarraTopoAdmin";
import s from "@/components/admin/admin.module.css";
import pa from "@/components/painel/painel.module.css";
import Icone from "@/components/plataforma/Icone";
import RodapeAzuos from "@/components/plataforma/RodapeAzuos";
import { exigirAdmin } from "@/lib/admin";
import { escaparRegex, POR_PAGINA, paginaDaUrl } from "@/lib/adminDados";
import { conectar } from "@/lib/db";
import { dataCurta, listarNomes } from "@/lib/formato";
import { ROTULO_STATUS, situacaoDoEvento, textoValidade } from "@/lib/publicacao";
import { ehTipoEvento, TIPOS, TIPOS_EVENTO } from "@/lib/tiposEvento";
import Evento from "@/models/Evento";
import Usuario from "@/models/Usuario";

export const metadata: Metadata = { title: "Eventos — Admin", robots: { index: false } };
export const dynamic = "force-dynamic";

type Busca = { busca?: string; tipo?: string; status?: string; plano?: string; pagina?: string };

export default async function PaginaEventosAdmin({ searchParams }: { searchParams: Busca }) {
  const admin = await exigirAdmin();

  const busca = String(searchParams.busca ?? "").trim();
  const tipo = String(searchParams.tipo ?? "");
  const status = String(searchParams.status ?? "");
  const plano = String(searchParams.plano ?? "");
  const pagina = paginaDaUrl(searchParams.pagina);

  await conectar();

  const filtro: Record<string, unknown> = {};
  if (busca) {
    const r = new RegExp(escaparRegex(busca), "i");
    filtro.$or = [{ slug: r }, { titulo: r }, { anfitrioes: r }];
  }
  if (ehTipoEvento(tipo)) filtro.tipo = tipo;
  if (status === "publicados") Object.assign(filtro, { publicado: true, bloqueado: { $ne: true } });
  if (status === "rascunhos") Object.assign(filtro, { publicado: false, bloqueado: { $ne: true } });
  if (status === "aguardando")
    Object.assign(filtro, { statusPublicacao: "aguardando_pagamento", bloqueado: { $ne: true } });
  if (status === "expirados")
    Object.assign(filtro, {
      statusPublicacao: "publicado",
      expiraEm: { $lt: new Date() },
      bloqueado: { $ne: true },
    });
  if (status === "bloqueados") filtro.bloqueado = true;

  // Filtro por plano: pega antes os ids das contas naquele plano.
  if (plano === "gratis" || plano === "pro") {
    const contas = await Usuario.find({ plano }).select("_id").lean();
    filtro.anfitriaoId = { $in: contas.map((c) => c._id) };
  }

  const [total, docs] = await Promise.all([
    Evento.countDocuments(filtro),
    Evento.find(filtro)
      .sort({ createdAt: -1 })
      .skip((pagina - 1) * POR_PAGINA)
      .limit(POR_PAGINA)
      .lean(),
  ]);

  // Dono de cada festa, numa consulta só.
  const donos = new Map<string, { nome: string; email: string; plano: string }>();
  const ids = docs.map((d) => String(d.anfitriaoId ?? "")).filter(Boolean);
  if (ids.length) {
    const contas = await Usuario.find({ _id: { $in: ids } }).select("nome email plano").lean();
    for (const c of contas)
      donos.set(String(c._id), {
        nome: String(c.nome ?? ""),
        email: String(c.email),
        plano: String(c.plano ?? "gratis"),
      });
  }

  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));
  const comPagina = (n: number) => {
    const p = new URLSearchParams();
    if (busca) p.set("busca", busca);
    if (tipo) p.set("tipo", tipo);
    if (status) p.set("status", status);
    if (plano) p.set("plano", plano);
    if (n > 1) p.set("pagina", String(n));
    const q = p.toString();
    return `/admin/eventos${q ? `?${q}` : ""}`;
  };

  return (
    <>
      <BarraTopoAdmin secao="eventos" nome={(admin.nome || admin.email).split(" ")[0]} />

      <main className={`${pa.folha} ${pa.folhaLarga}`}>
        <div className={pa.cabecalhoPagina}>
          <div>
            <h1 className={`${pa.titulo} ${pa.tituloMedio}`}>Eventos</h1>
            <p className={pa.subtitulo}>
              {total} festa{total === 1 ? "" : "s"}{" "}
              {busca || tipo || status || plano ? "no filtro" : "na plataforma"}.
            </p>
          </div>
        </div>

        <form className={s.filtros} method="get">
          <label className={pa.campo}>
            <span className={pa.rotulo}>Buscar por nome ou endereço</span>
            <input type="search" name="busca" defaultValue={busca} placeholder="ex: talita-e-kel" />
          </label>
          <label className={pa.campo}>
            <span className={pa.rotulo}>Tipo</span>
            <select name="tipo" defaultValue={tipo}>
              <option value="">Todos</option>
              {TIPOS_EVENTO.map((t) => (
                <option key={t} value={t}>
                  {TIPOS[t].rotulo}
                </option>
              ))}
            </select>
          </label>
          <label className={pa.campo}>
            <span className={pa.rotulo}>Status</span>
            <select name="status" defaultValue={status}>
              <option value="">Todos</option>
              <option value="publicados">Publicados</option>
              <option value="aguardando">Aguardando pagamento</option>
              <option value="expirados">Fora do ar (validade)</option>
              <option value="rascunhos">Rascunhos</option>
              <option value="bloqueados">Bloqueados</option>
            </select>
          </label>
          <label className={pa.campo}>
            <span className={pa.rotulo}>Plano</span>
            <select name="plano" defaultValue={plano}>
              <option value="">Todos</option>
              <option value="gratis">Grátis</option>
              <option value="pro">Pro</option>
            </select>
          </label>
          <button type="submit" className={`${pa.botao} ${pa.secundario} ${pa.pequeno}`}>
            Filtrar
          </button>
        </form>

        {docs.length === 0 ? (
          <p className={pa.vazio}>Nenhuma festa encontrada com esse filtro.</p>
        ) : (
          <div className={s.lista}>
            {docs.map((evento) => {
              const id = String(evento._id);
              const tipoEvento = ehTipoEvento(evento.tipo) ? evento.tipo : "festa";
              const bloqueado = Boolean(evento.bloqueado);
              const situacao = situacaoDoEvento(evento as Record<string, any>);
              const noAr = situacao === "publicado" && !bloqueado;
              const dono = donos.get(String(evento.anfitriaoId));
              return (
                <div key={id} className={`${s.item} ${bloqueado ? s.itemBloqueado : ""}`}>
                  <div>
                    <div className={s.itemNome}>
                      {listarNomes((evento.anfitrioes ?? []).map(String)) ||
                        String(evento.titulo ?? "") ||
                        "(sem nomes)"}
                    </div>
                    <div className={s.itemMeta}>
                      /{String(evento.slug)} · {TIPOS[tipoEvento].rotulo} ·{" "}
                      {evento.data ? dataCurta(new Date(evento.data)) : "sem data"}
                      {evento.codigoPedido ? ` · pedido ${String(evento.codigoPedido)}` : ""}
                      {evento.expiraEm ? ` · no ar até ${textoValidade(evento.expiraEm)}` : ""}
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
                    {dono && ` · plano ${dono.plano === "pro" ? "Pro" : "Grátis"}`}
                    {bloqueado && evento.motivoBloqueio ? ` · motivo: ${evento.motivoBloqueio}` : ""}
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
                    {noAr && (
                      <a
                        href={`/${String(evento.slug)}`}
                        target="_blank"
                        rel="noopener"
                        className={`${pa.botao} ${pa.fantasma} ${pa.pequeno}`}
                      >
                        <Icone nome="olho" />
                        Abrir convite
                      </a>
                    )}
                    {situacao === "aguardando_pagamento" && (
                      <Link href="/admin/pedidos" className={`${pa.botao} ${pa.pequeno}`}>
                        Ver pedido
                      </Link>
                    )}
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

        {paginas > 1 && (
          <div className={s.paginas}>
            {pagina > 1 && (
              <Link href={comPagina(pagina - 1)} className={`${pa.botao} ${pa.secundario} ${pa.pequeno}`}>
                <Icone nome="esquerda" /> Anterior
              </Link>
            )}
            <span className={s.contagem}>
              página {pagina} de {paginas}
            </span>
            {pagina < paginas && (
              <Link href={comPagina(pagina + 1)} className={`${pa.botao} ${pa.secundario} ${pa.pequeno}`}>
                Próxima <Icone nome="direita" />
              </Link>
            )}
          </div>
        )}
      </main>

      <RodapeAzuos />
    </>
  );
}

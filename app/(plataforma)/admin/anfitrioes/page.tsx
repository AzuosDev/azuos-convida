// Lista de anfitriões, com busca por nome/e-mail e filtro por plano.
// A busca é um formulário GET: a tela inteira é servidor, sem JavaScript.
import type { Metadata } from "next";
import Link from "next/link";
import BarraTopoAdmin from "@/components/admin/BarraTopoAdmin";
import s from "@/components/admin/admin.module.css";
import pa from "@/components/painel/painel.module.css";
import Icone from "@/components/plataforma/Icone";
import RodapeAzuos from "@/components/plataforma/RodapeAzuos";
import { exigirAdmin } from "@/lib/admin";
import { escaparRegex, POR_PAGINA, paginaDaUrl } from "@/lib/adminDados";
import { conectar } from "@/lib/db";
import { dataCurta } from "@/lib/formato";
import Evento from "@/models/Evento";
import Usuario from "@/models/Usuario";

export const metadata: Metadata = { title: "Anfitriões — Admin", robots: { index: false } };
export const dynamic = "force-dynamic";

type Busca = { busca?: string; plano?: string; situacao?: string; pagina?: string };

export default async function PaginaAnfitrioes({ searchParams }: { searchParams: Busca }) {
  const admin = await exigirAdmin();

  const busca = String(searchParams.busca ?? "").trim();
  const plano = String(searchParams.plano ?? "");
  const situacao = String(searchParams.situacao ?? "");
  const pagina = paginaDaUrl(searchParams.pagina);

  const filtro: Record<string, unknown> = {};
  if (busca) {
    const r = new RegExp(escaparRegex(busca), "i");
    filtro.$or = [{ nome: r }, { email: r }];
  }
  if (plano === "gratis" || plano === "pro") filtro.plano = plano;
  if (situacao === "bloqueados") filtro.bloqueado = true;
  if (situacao === "admins") filtro.papel = "admin";

  await conectar();
  const [total, docs] = await Promise.all([
    Usuario.countDocuments(filtro),
    Usuario.find(filtro)
      .sort({ createdAt: -1 })
      .skip((pagina - 1) * POR_PAGINA)
      .limit(POR_PAGINA)
      .lean(),
  ]);

  // Quantas festas cada conta tem, numa consulta só.
  const contagem = new Map<string, number>();
  if (docs.length) {
    const totais = await Evento.aggregate<{ _id: unknown; total: number }>([
      { $match: { anfitriaoId: { $in: docs.map((d) => d._id) } } },
      { $group: { _id: "$anfitriaoId", total: { $sum: 1 } } },
    ]);
    for (const t of totais) contagem.set(String(t._id), t.total);
  }

  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));
  const comPagina = (n: number) => {
    const p = new URLSearchParams();
    if (busca) p.set("busca", busca);
    if (plano) p.set("plano", plano);
    if (situacao) p.set("situacao", situacao);
    if (n > 1) p.set("pagina", String(n));
    const q = p.toString();
    return `/admin/anfitrioes${q ? `?${q}` : ""}`;
  };

  return (
    <>
      <BarraTopoAdmin secao="anfitrioes" nome={(admin.nome || admin.email).split(" ")[0]} />

      <main className={`${pa.folha} ${pa.folhaLarga}`}>
        <div className={pa.cabecalhoPagina}>
          <div>
            <h1 className={`${pa.titulo} ${pa.tituloMedio}`}>Anfitriões</h1>
            <p className={pa.subtitulo}>
              {total} conta{total === 1 ? "" : "s"} {busca || plano || situacao ? "no filtro" : "na plataforma"}.
            </p>
          </div>
        </div>

        <form className={s.filtros} method="get">
          <label className={pa.campo}>
            <span className={pa.rotulo}>Buscar por nome ou e-mail</span>
            <input type="search" name="busca" defaultValue={busca} placeholder="ex: Talita" />
          </label>
          <label className={pa.campo}>
            <span className={pa.rotulo}>Plano</span>
            <select name="plano" defaultValue={plano}>
              <option value="">Todos</option>
              <option value="gratis">Grátis</option>
              <option value="pro">Pro</option>
            </select>
          </label>
          <label className={pa.campo}>
            <span className={pa.rotulo}>Situação</span>
            <select name="situacao" defaultValue={situacao}>
              <option value="">Todas</option>
              <option value="bloqueados">Bloqueados</option>
              <option value="admins">Admins</option>
            </select>
          </label>
          <button type="submit" className={`${pa.botao} ${pa.secundario} ${pa.pequeno}`}>
            Filtrar
          </button>
        </form>

        {docs.length === 0 ? (
          <p className={pa.vazio}>Nenhuma conta encontrada com esse filtro.</p>
        ) : (
          <div className={s.lista}>
            {docs.map((doc) => {
              const id = String(doc._id);
              const bloqueado = Boolean(doc.bloqueado);
              return (
                <div key={id} className={`${s.item} ${bloqueado ? s.itemBloqueado : ""}`}>
                  <div>
                    <div className={s.itemNome}>{String(doc.nome ?? "") || "(sem nome)"}</div>
                    <div className={s.itemMeta}>{String(doc.email)}</div>
                  </div>
                  <div className={s.itemMeta}>
                    {contagem.get(id) ?? 0} festa(s) · desde{" "}
                    {doc.createdAt ? dataCurta(new Date(doc.createdAt)) : "—"}
                  </div>
                  <div className={s.itemEtiquetas}>
                    <span className={`${pa.chip} ${doc.plano === "pro" ? pa.chipRoxo : ""}`}>
                      {doc.plano === "pro" ? "Pro" : "Grátis"}
                    </span>
                    {doc.papel === "admin" && (
                      <span className={`${pa.chip} ${pa.chipRoxo}`}>
                        <Icone nome="escudo" /> admin
                      </span>
                    )}
                    {bloqueado && <span className={pa.etiqueta}>bloqueado</span>}
                  </div>
                  <div className={s.itemAcoes}>
                    <Link
                      href={`/admin/anfitrioes/${id}`}
                      className={`${pa.botao} ${pa.secundario} ${pa.pequeno}`}
                    >
                      Ver detalhes
                    </Link>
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

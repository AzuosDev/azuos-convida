// Registro de ações do admin. Somente leitura — nada aqui pode ser apagado pela tela.
import type { Metadata } from "next";
import Link from "next/link";
import BarraTopoAdmin from "@/components/admin/BarraTopoAdmin";
import s from "@/components/admin/admin.module.css";
import pa from "@/components/painel/painel.module.css";
import Icone from "@/components/plataforma/Icone";
import RodapeAzuos from "@/components/plataforma/RodapeAzuos";
import { exigirAdmin } from "@/lib/admin";
import { POR_PAGINA, paginaDaUrl } from "@/lib/adminDados";
import { conectar } from "@/lib/db";
import { FUSO } from "@/lib/formato";
import LogAdmin, { ACOES_ADMIN, type AcaoAdmin } from "@/models/LogAdmin";

export const metadata: Metadata = { title: "Registro — Admin", robots: { index: false } };
export const dynamic = "force-dynamic";

/** Como cada ação aparece na tela. */
const ROTULO_ACAO: Record<AcaoAdmin, string> = {
  "plano-usuario": "mudou o plano",
  "bloquear-usuario": "bloqueou a conta",
  "desbloquear-usuario": "desbloqueou a conta",
  "bloquear-evento": "bloqueou a festa",
  "desbloquear-evento": "desbloqueou a festa",
  "despublicar-evento": "despublicou a festa",
  "editar-plano": "editou o plano",
  "ver-como-anfitriao": "abriu o convite como anfitrião",
  "confirmar-pagamento": "confirmou o pagamento e publicou",
  "recusar-pagamento": "recusou o pedido de publicação",
  "publicar-cortesia": "publicou como cortesia",
  "estender-validade": "estendeu a validade do convite",
  "editar-ajustes": "editou os ajustes da plataforma",
  "exportar-financeiro": "exportou o financeiro",
};

const quando = (data: Date) =>
  new Intl.DateTimeFormat("pt-BR", {
    timeZone: FUSO,
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(data);

export default async function PaginaRegistro({
  searchParams,
}: {
  searchParams: { acao?: string; pagina?: string };
}) {
  const admin = await exigirAdmin();
  const acao = String(searchParams.acao ?? "");
  const pagina = paginaDaUrl(searchParams.pagina);

  const filtro: Record<string, unknown> = {};
  if ((ACOES_ADMIN as readonly string[]).includes(acao)) filtro.acao = acao;

  await conectar();
  const [total, docs] = await Promise.all([
    LogAdmin.countDocuments(filtro),
    LogAdmin.find(filtro)
      .sort({ data: -1 })
      .skip((pagina - 1) * POR_PAGINA)
      .limit(POR_PAGINA)
      .lean(),
  ]);

  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));
  const comPagina = (n: number) => {
    const p = new URLSearchParams();
    if (acao) p.set("acao", acao);
    if (n > 1) p.set("pagina", String(n));
    const q = p.toString();
    return `/admin/registro${q ? `?${q}` : ""}`;
  };

  return (
    <>
      <BarraTopoAdmin secao="registro" nome={(admin.nome || admin.email).split(" ")[0]} />

      <main className={`${pa.folha} ${pa.folhaLarga}`}>
        <div className={pa.cabecalhoPagina}>
          <div>
            <h1 className={`${pa.titulo} ${pa.tituloMedio}`}>Registro de ações</h1>
            <p className={pa.subtitulo}>
              {total} ação{total === 1 ? "" : "ões"} registrada{total === 1 ? "" : "s"}.
            </p>
          </div>
        </div>

        <form className={s.filtros} method="get">
          <label className={pa.campo}>
            <span className={pa.rotulo}>Tipo de ação</span>
            <select name="acao" defaultValue={acao}>
              <option value="">Todas</option>
              {ACOES_ADMIN.map((a) => (
                <option key={a} value={a}>
                  {ROTULO_ACAO[a]}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className={`${pa.botao} ${pa.secundario} ${pa.pequeno}`}>
            Filtrar
          </button>
        </form>

        {docs.length === 0 ? (
          <p className={pa.vazio}>Nenhuma ação registrada ainda.</p>
        ) : (
          <div className={s.lista}>
            {docs.map((log) => (
              <div key={String(log._id)} className={s.log}>
                <span className={s.logData}>{quando(new Date(log.data ?? new Date()))}</span>
                <span className={s.logAcao}>
                  {ROTULO_ACAO[log.acao as AcaoAdmin] ?? String(log.acao)}
                </span>
                <span className={s.logAlvo}>
                  {String(log.alvoRotulo ?? "") || String(log.alvo ?? "")}
                  {log.detalhes ? ` — ${String(log.detalhes)}` : ""}
                  <br />
                  <span className={s.logAdmin}>por {String(log.adminEmail ?? "admin")}</span>
                </span>
              </div>
            ))}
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

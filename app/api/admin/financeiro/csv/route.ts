// Exportação do financeiro em CSV. Só admin.
// Uma linha por cobrança (inclusive canceladas), para conferir na planilha.
import { exigirAdmin, registrarLog } from "@/lib/admin";
import { executar } from "@/lib/painel";
import { conectar } from "@/lib/db";
import Cobranca from "@/models/Cobranca";
import Evento from "@/models/Evento";
import Usuario from "@/models/Usuario";

// Depende da sessão do admin: nunca é gerada no build.
export const dynamic = "force-dynamic";

/** Escapa um campo para CSV (vírgula, aspas e quebra de linha). */
function celula(valor: unknown) {
  const texto = valor === null || valor === undefined ? "" : String(valor);
  return /[",\n;]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
}

const iso = (data: unknown) => {
  if (!data) return "";
  const d = new Date(data as string);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString();
};

export async function GET() {
  return executar(async () => {
    const admin = await exigirAdmin();
    await conectar();

    const cobrancas = await Cobranca.find({}).sort({ solicitadoEm: -1 }).limit(5000).lean();

    // Slug da festa e e-mail da conta, em duas consultas.
    const eventos = new Map<string, string>();
    const contas = new Map<string, string>();
    if (cobrancas.length) {
      const [docsEvento, docsConta] = await Promise.all([
        Evento.find({ _id: { $in: cobrancas.map((c) => String(c.eventoId)) } }).select("slug").lean(),
        Usuario.find({ _id: { $in: cobrancas.map((c) => String(c.usuarioId)) } }).select("email").lean(),
      ]);
      for (const e of docsEvento) eventos.set(String(e._id), String(e.slug ?? ""));
      for (const c of docsConta) contas.set(String(c._id), String(c.email ?? ""));
    }

    const cabecalho = [
      "pedido",
      "status",
      "valor",
      "plano",
      "plano_nome",
      "forma",
      "provedor",
      "evento",
      "anfitriao",
      "solicitado_em",
      "confirmado_em",
      "cancelado_em",
      "confirmado_por",
      "observacao",
    ];

    const linhas = cobrancas.map((c) =>
      [
        c.codigoPedido,
        c.status,
        Number(c.valor ?? 0).toFixed(2).replace(".", ","),
        c.plano,
        c.planoNome,
        c.forma ?? "",
        c.provedor,
        eventos.get(String(c.eventoId)) ?? "",
        contas.get(String(c.usuarioId)) ?? "",
        iso(c.solicitadoEm),
        iso(c.confirmadoEm),
        iso(c.canceladoEm),
        c.confirmadoPor,
        c.observacao,
      ]
        .map(celula)
        .join(";")
    );

    await registrarLog(admin, "exportar-financeiro", "financeiro", "exportar CSV", `${linhas.length} linhas`);

    const hoje = new Date().toISOString().slice(0, 10);
    // BOM na frente: o Excel em pt-BR abre os acentos corretamente.
    return new Response(`\uFEFF${[cabecalho.join(";"), ...linhas].join("\r\n")}\r\n`, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="azuos-convida-financeiro-${hoje}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  });
}

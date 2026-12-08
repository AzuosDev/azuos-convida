// Exportação dos presentes recebidos em CSV, para o anfitrião conferir na
// planilha ou escrever os agradecimentos. Só o dono do evento.
import { exigirEvento, executar } from "@/lib/painel";
import Pagamento from "@/models/Pagamento";
import { ROTULO_METODO, ROTULO_ORIGEM, ROTULO_STATUS_PAGAMENTO } from "@/lib/recebidos";
import type { MetodoPagamento, OrigemPagamento, StatusPagamento } from "@/models/Pagamento";

// Depende da sessão: nunca é gerada no build.
export const dynamic = "force-dynamic";

/** Escapa um campo para CSV (vírgula, aspas, ponto e vírgula e quebra de linha). */
function celula(valor: unknown) {
  const texto = valor === null || valor === undefined ? "" : String(valor);
  return /[",\n;]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
}

const iso = (data: unknown) => {
  if (!data) return "";
  const d = new Date(data as string);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString();
};

type Contexto = { params: { id: string } };

export async function GET(_req: Request, { params }: Contexto) {
  return executar(async () => {
    const { evento } = await exigirEvento(params.id);

    const pagamentos = await Pagamento.find({ eventoId: evento._id })
      .sort({ createdAt: -1 })
      .limit(5000)
      .lean();

    const cabecalho = [
      "codigo",
      "convidado",
      "presente",
      "valor",
      "valor_liquido",
      "taxa_plataforma",
      "metodo",
      "status",
      "origem",
      "id_mercadopago",
      "recado",
      "registrado_em",
      "confirmado_em",
      "cancelado_em",
    ];

    const linhas = pagamentos.map((p) =>
      [
        p.txid,
        p.convidadoNome,
        p.presenteNome || "Presente com valor livre",
        Number(p.valor ?? 0).toFixed(2).replace(".", ","),
        Number(p.valorLiquido ?? 0).toFixed(2).replace(".", ","),
        Number(p.taxaPlataforma ?? 0).toFixed(2).replace(".", ","),
        ROTULO_METODO[p.metodo as MetodoPagamento] ?? p.metodo,
        ROTULO_STATUS_PAGAMENTO[p.status as StatusPagamento] ?? p.status,
        ROTULO_ORIGEM[(p.origem ?? "direto") as OrigemPagamento] ?? p.origem,
        p.mpPaymentId ?? "",
        p.recado,
        iso(p.createdAt),
        iso(p.confirmadoEm),
        iso(p.canceladoEm),
      ]
        .map(celula)
        .join(";")
    );

    // BOM na frente: o Excel em pt-BR abre os acentos corretamente.
    return new Response(`\uFEFF${[cabecalho.join(";"), ...linhas].join("\r\n")}\r\n`, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="presentes-${evento.slug}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  });
}

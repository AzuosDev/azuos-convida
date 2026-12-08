// Exportação das confirmações de presença em CSV, para o anfitrião montar as
// mesas ou passar a lista para o buffê. Só o dono do evento.
import { exigirEvento, executar } from "@/lib/painel";
import { confirmacaoPainel } from "@/lib/rsvp";
import Confirmacao from "@/models/Confirmacao";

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

    const docs = await Confirmacao.find({ eventoId: evento._id })
      .sort({ createdAt: -1 })
      .limit(5000)
      .lean();

    const cabecalho = [
      "nome",
      "telefone",
      "vai",
      "acompanhantes",
      "nomes_acompanhantes",
      "pessoas",
      "recado",
      "respondido_em",
    ];

    const linhas = docs.map((doc) => {
      const c = confirmacaoPainel(doc as Record<string, any>);
      return [
        c.nome,
        c.telefone,
        c.vai ? "sim" : "não",
        c.acompanhantes,
        c.nomesAcompanhantes.join(", "),
        c.pessoas,
        c.mensagem,
        iso((doc as Record<string, any>).createdAt),
      ]
        .map(celula)
        .join(";");
    });

    // BOM na frente: o Excel em pt-BR abre os acentos corretamente.
    return new Response(`\uFEFF${[cabecalho.join(";"), ...linhas].join("\r\n")}\r\n`, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="confirmacoes-${evento.slug}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  });
}

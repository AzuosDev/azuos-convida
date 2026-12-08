// Serialização dos presentes para o painel.
import type { PresentePainel } from "./tipos";

export function presentePainel(doc: Record<string, any>): PresentePainel {
  return {
    id: String(doc._id),
    nome: String(doc.nome),
    valor: Number(doc.valor),
    imagem: String(doc.imagem ?? ""),
    cotas: doc.cotas == null ? null : Number(doc.cotas),
    ativo: Boolean(doc.ativo),
    ordem: Number(doc.ordem ?? 0),
  };
}

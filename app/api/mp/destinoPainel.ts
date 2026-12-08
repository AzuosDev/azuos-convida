// Para onde o anfitrião volta depois de passar pelo Mercado Pago.
// Usado pelas rotas /api/mp/conectar e /api/mp/callback (arquivo colocado
// nesta pasta de propósito: não é uma rota, só o endereço comum às duas).
import { isValidObjectId } from "mongoose";
import { urlDoSite } from "@/lib/site";

/** Avisos que o painel entende (ver components/painel/AbaRecebimento.tsx). */
export type AvisoMp = "conectado" | "erro" | "recusado" | "indisponivel";

/** A aba Recebimento da festa de onde ele saiu, ou a lista de festas. */
export function destinoPainel(eventoId: string, aviso: AvisoMp) {
  const daFesta = isValidObjectId(eventoId);
  const url = new URL(daFesta ? `/painel/eventos/${eventoId}` : "/painel", urlDoSite());
  if (daFesta) url.searchParams.set("aba", "recebimento");
  url.searchParams.set("mp", aviso);
  return url;
}

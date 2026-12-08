import type { Metadata } from "next";
import AssistenteNovoEvento from "@/components/painel/AssistenteNovoEvento";
import { urlDoSite } from "@/lib/site";

export const metadata: Metadata = { title: "Nova festa — Azuos Convida" };

// O assistente monta a tela inteira: trilha de passos no topo, folha no meio e
// a barra de ação fixa embaixo. Por isso nenhuma caixa envolve ele aqui.
export default function PaginaNovoEvento() {
  const urlBase = urlDoSite().replace(/^https?:\/\//, "");
  return <AssistenteNovoEvento urlBase={urlBase} />;
}

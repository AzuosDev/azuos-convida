import type { Metadata } from "next";
import AssistenteNovoEvento from "@/components/painel/AssistenteNovoEvento";
import s from "@/components/painel/painel.module.css";
import { urlDoSite } from "@/lib/site";

export const metadata: Metadata = { title: "Novo evento — Azuos Convida" };

export default function PaginaNovoEvento() {
  const urlBase = urlDoSite().replace(/^https?:\/\//, "");
  return (
    <main className={s.conteudo}>
      <AssistenteNovoEvento urlBase={urlBase} />
    </main>
  );
}

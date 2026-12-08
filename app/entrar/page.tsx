import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { googleAtivo } from "@/auth.config";
import FormularioEntrar from "@/components/painel/FormularioEntrar";
import "@/components/painel/fontes";
import s from "@/components/painel/painel.module.css";
import { destinoSeguro } from "@/lib/destino";
import { usuarioDaSessao } from "@/lib/painel";

export const metadata: Metadata = { title: "Entrar — Azuos Convida" };

export default async function PaginaEntrar({
  searchParams,
}: {
  searchParams: { callbackUrl?: string };
}) {
  if (await usuarioDaSessao()) redirect("/painel");
  const destino = destinoSeguro(searchParams.callbackUrl);

  return (
    <main className={s.pagina}>
      <div className={s.conteudo}>
        <p className={s.marca}>Azuos Convida</p>
        <h1 className={s.titulo}>Entrar</h1>
        <p className={s.subtitulo}>Acesse o painel para criar e editar seus convites.</p>
        <FormularioEntrar destino={destino} google={googleAtivo} />
      </div>
    </main>
  );
}

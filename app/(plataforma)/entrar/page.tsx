import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { googleAtivo } from "@/auth.config";
import FormularioEntrar from "@/components/painel/FormularioEntrar";
import s from "@/components/painel/painel.module.css";
import AlternarTema from "@/components/plataforma/AlternarTema";
import LogoAzuosConvida from "@/components/plataforma/LogoAzuosConvida";
import RodapeAzuos from "@/components/plataforma/RodapeAzuos";
import { destinoSeguro } from "@/lib/destino";
import { metadataPlataforma } from "../metadataPlataforma";
import { usuarioDaSessao } from "@/lib/painel";

export const metadata: Metadata = metadataPlataforma(
  "Entrar — Azuos Convida",
  "Acesse o painel para criar e editar seus convites."
);

export default async function PaginaEntrar({
  searchParams,
}: {
  searchParams: { callbackUrl?: string };
}) {
  if (await usuarioDaSessao()) redirect("/painel");
  const destino = destinoSeguro(searchParams.callbackUrl);

  return (
    <div className={s.pagina}>
      <header className={s.topo}>
        <Link href="/" className={s.marca}>
          <LogoAzuosConvida tamanho={28} />
        </Link>
        <AlternarTema />
      </header>
      <main className={s.conteudo}>
        <h1 className={s.titulo}>Entrar</h1>
        <p className={s.subtitulo}>Acesse o painel para criar e editar seus convites.</p>
        <FormularioEntrar destino={destino} google={googleAtivo} />
      </main>
      <RodapeAzuos />
    </div>
  );
}

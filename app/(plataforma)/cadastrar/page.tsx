import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { googleAtivo } from "@/auth.config";
import FormularioCadastrar from "@/components/painel/FormularioCadastrar";
import s from "@/components/painel/painel.module.css";
import AlternarTema from "@/components/plataforma/AlternarTema";
import LogoAzuosConvida from "@/components/plataforma/LogoAzuosConvida";
import RodapeAzuos from "@/components/plataforma/RodapeAzuos";
import { destinoSeguro } from "@/lib/destino";
import { metadataPlataforma } from "../metadataPlataforma";
import { usuarioDaSessao } from "@/lib/painel";
import { MINIMO_SENHA } from "@/lib/senha";

export const metadata: Metadata = metadataPlataforma(
  "Criar conta — Azuos Convida",
  "Monte o convite, publique o link e receba os presentes por Pix ou cartão."
);

export default async function PaginaCadastrar({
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
        <h1 className={s.titulo}>Criar conta</h1>
        <p className={s.subtitulo}>
          Monte o convite, publique o link e receba os presentes por Pix ou cartão.
        </p>
        <FormularioCadastrar
          destino={destino}
          google={googleAtivo}
          minimoSenha={MINIMO_SENHA}
        />
      </main>
      <RodapeAzuos />
    </div>
  );
}

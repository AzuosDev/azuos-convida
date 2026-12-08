import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { googleAtivo } from "@/auth.config";
import FormularioCadastrar from "@/components/painel/FormularioCadastrar";
import "@/components/painel/fontes";
import s from "@/components/painel/painel.module.css";
import { destinoSeguro } from "@/lib/destino";
import { usuarioDaSessao } from "@/lib/painel";
import { MINIMO_SENHA } from "@/lib/senha";

export const metadata: Metadata = { title: "Criar conta — Azuos Convida" };

export default async function PaginaCadastrar({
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
        <h1 className={s.titulo}>Criar conta</h1>
        <p className={s.subtitulo}>
          Monte o convite, publique o link e receba os presentes por Pix ou cartão.
        </p>
        <FormularioCadastrar
          destino={destino}
          google={googleAtivo}
          minimoSenha={MINIMO_SENHA}
        />
      </div>
    </main>
  );
}

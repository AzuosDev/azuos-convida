import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { googleAtivo } from "@/auth.config";
import FormularioCadastrar from "@/components/painel/FormularioCadastrar";
import s from "@/components/painel/painel.module.css";
import AlternarTema from "@/components/plataforma/AlternarTema";
import { FolhaConvite } from "@/components/plataforma/ArteConvite";
import LogoAzuosConvida from "@/components/plataforma/LogoAzuosConvida";
import { destinoSeguro } from "@/lib/destino";
import { usuarioDaSessao } from "@/lib/painel";
import { MINIMO_SENHA } from "@/lib/senha";
import { metadataPlataforma } from "../metadataPlataforma";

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
    <div className={s.telaEntrar}>
      <div className={s.ladoArte}>
        <div className={s.falaArte}>
          <FolhaConvite
            topo="Vamos casar"
            nome="Talita & Kel"
            frase="convidam você para a celebração do nosso casamento"
            diaSemana="Sáb"
            dia="09"
            mes="Mai"
          />
          <p>
            A conta é de graça. Monte o convite inteiro, veja a prévia e publique quando estiver do
            jeito que você quer.
          </p>
        </div>
      </div>

      <div className={s.ladoForm}>
        <div className={s.caixaForm}>
          <div className={s.topoEntrar}>
            <Link href="/" className={s.marca} aria-label="Azuos Convida — início">
              <LogoAzuosConvida tamanho={28} />
            </Link>
            <AlternarTema />
          </div>

          <div>
            <h1 className={`${s.titulo} ${s.tituloMedio}`}>Vamos criar sua festa.</h1>
            <p className={s.subtitulo}>
              Monte o convite, publique o link e receba os presentes por Pix ou cartão.
            </p>
          </div>

          <FormularioCadastrar destino={destino} google={googleAtivo} minimoSenha={MINIMO_SENHA} />
        </div>
      </div>
    </div>
  );
}

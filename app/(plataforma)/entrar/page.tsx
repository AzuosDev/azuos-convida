import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { googleAtivo } from "@/auth.config";
import FormularioEntrar from "@/components/painel/FormularioEntrar";
import s from "@/components/painel/painel.module.css";
import AlternarTema from "@/components/plataforma/AlternarTema";
import { FolhaConvite } from "@/components/plataforma/ArteConvite";
import LogoAzuosConvida from "@/components/plataforma/LogoAzuosConvida";
import { destinoSeguro } from "@/lib/destino";
import { usuarioDaSessao } from "@/lib/painel";
import { metadataPlataforma } from "../metadataPlataforma";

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
    <div className={s.telaEntrar}>
      {/* Lado da arte: um convite, para a tela de login já falar do produto. */}
      <div className={s.ladoArte}>
        <div className={s.falaArte}>
          <FolhaConvite
            topo="Chá de bebê"
            nome="Benício"
            frase="a mamãe Carol espera você para o chá do nosso menino"
            diaSemana="Dom"
            dia="22"
            mes="Mar"
          />
          <p>
            Casamento, aniversário, chá, formatura ou festa: o convite vai no link e os presentes
            caem na conta de quem convida.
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
            <h1 className={`${s.titulo} ${s.tituloMedio}`}>Bom te ver de novo.</h1>
            <p className={s.subtitulo}>Entre para continuar montando a sua festa.</p>
          </div>

          <FormularioEntrar destino={destino} google={googleAtivo} />
        </div>
      </div>
    </div>
  );
}

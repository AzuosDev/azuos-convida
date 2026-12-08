import { isValidObjectId } from "mongoose";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import AbaDados from "@/components/painel/AbaDados";
import Compartilhar from "@/components/painel/Compartilhar";
import EditorFotos from "@/components/painel/EditorFotos";
import EditorPresentes from "@/components/painel/EditorPresentes";
import PreviaConvite from "@/components/painel/PreviaConvite";
import s from "@/components/painel/painel.module.css";
import { conectar } from "@/lib/db";
import { dataCurta, listarNomes } from "@/lib/formato";
import { formularioDoEvento } from "@/lib/formularioEvento";
import { usuarioDaSessao } from "@/lib/painel";
import { presentePainel } from "@/lib/presentes";
import { urlDoSite } from "@/lib/site";
import { ehTipoEvento, TIPOS } from "@/lib/tiposEvento";
import Evento from "@/models/Evento";
import Presente from "@/models/Presente";

export const metadata: Metadata = { title: "Editar evento — Azuos Convida" };

const ABAS = [
  { chave: "dados", rotulo: "Dados" },
  { chave: "fotos", rotulo: "Fotos" },
  { chave: "presentes", rotulo: "Presentes" },
  { chave: "previa", rotulo: "Prévia" },
  { chave: "recebidos", rotulo: "Recebidos" },
  { chave: "convidados", rotulo: "Convidados" },
  { chave: "compartilhar", rotulo: "Compartilhar" },
] as const;

type Aba = (typeof ABAS)[number]["chave"];

type Props = { params: { id: string }; searchParams: { aba?: string } };

export default async function PaginaEvento({ params, searchParams }: Props) {
  const usuario = await usuarioDaSessao();
  if (!usuario) redirect("/entrar");
  if (!isValidObjectId(params.id)) notFound();

  await conectar();
  // A consulta já inclui o anfitriaoId: ninguém abre o evento de outra pessoa.
  const doc = await Evento.findOne({ _id: params.id, anfitriaoId: usuario.id }).lean();
  if (!doc) notFound();

  const aba: Aba = (ABAS.find((a) => a.chave === searchParams.aba)?.chave ?? "dados") as Aba;
  const tipo = ehTipoEvento(doc.tipo) ? doc.tipo : "festa";
  const formulario = formularioDoEvento(doc as Record<string, any>, tipo);
  const nomes = listarNomes(formulario.anfitrioes.filter(Boolean));
  const site = urlDoSite();

  const presentes =
    aba === "presentes"
      ? (await Presente.find({ eventoId: params.id }).sort({ ordem: 1, createdAt: 1 }).lean()).map(
          (p) => presentePainel(p as Record<string, any>)
        )
      : [];

  return (
    <>
      <div className={s.conteudo} style={{ paddingBottom: 14 }}>
        <div className={s.cartaoTopo}>
          <div>
            <h1 className={s.titulo}>{nomes || "Novo evento"}</h1>
            <p className={s.cartaoInfo}>
              {TIPOS[tipo].rotulo}
              {doc.data ? ` · ${dataCurta(new Date(doc.data))}` : ""}
              <br />
              <Link href={`/${doc.slug}`} target="_blank">
                /{doc.slug}
              </Link>
            </p>
          </div>
          <span className={`${s.etiqueta} ${doc.publicado ? s.publicado : ""}`}>
            {doc.publicado ? "Publicado" : "Rascunho"}
          </span>
        </div>
      </div>

      <nav className={s.abas}>
        {ABAS.map(({ chave, rotulo }) => (
          <Link
            key={chave}
            href={`/painel/eventos/${params.id}?aba=${chave}`}
            className={`${s.aba} ${aba === chave ? s.abaAtiva : ""}`}
            scroll={false}
          >
            {rotulo}
          </Link>
        ))}
      </nav>

      <main className={s.conteudo}>
        {aba === "dados" && (
          <AbaDados
            eventoId={params.id}
            formulario={formulario}
            slug={String(doc.slug)}
            publicado={Boolean(doc.publicado)}
            urlBase={site.replace(/^https?:\/\//, "")}
          />
        )}

        {aba === "fotos" && <EditorFotos eventoId={params.id} fotos={formulario.fotos} />}

        {aba === "presentes" && (
          <EditorPresentes eventoId={params.id} presentes={presentes} tipo={tipo} />
        )}

        {aba === "previa" && (
          <PreviaConvite
            eventoId={params.id}
            publicado={Boolean(doc.publicado)}
            slug={String(doc.slug)}
          />
        )}

        {aba === "recebidos" && (
          <>
            <h2 className={s.secaoTitulo}>Presentes recebidos</h2>
            <p className={s.vazio}>
              Os presentes pagos aparecem aqui — com convidado, valor, método e recado — depois que
              você conectar sua conta Mercado Pago.
            </p>
          </>
        )}

        {aba === "convidados" && (
          <>
            <h2 className={s.secaoTitulo}>Confirmações de presença</h2>
            <p className={s.vazio}>
              Hoje a confirmação vai pelo WhatsApp que você cadastrou na aba Dados. A lista de
              convidados dentro do site entra na próxima etapa do produto.
            </p>
          </>
        )}

        {aba === "compartilhar" && (
          <Compartilhar
            url={`${site}/${doc.slug}`}
            publicado={Boolean(doc.publicado)}
            nomes={nomes}
          />
        )}
      </main>
    </>
  );
}

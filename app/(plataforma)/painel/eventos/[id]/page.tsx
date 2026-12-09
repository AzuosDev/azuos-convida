import { isValidObjectId } from "mongoose";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import AbaConfirmacoes from "@/components/painel/AbaConfirmacoes";
import AbaDados from "@/components/painel/AbaDados";
import AbaRecebidos from "@/components/painel/AbaRecebidos";
import AbaRecebimento from "@/components/painel/AbaRecebimento";
import AcaoPublicar from "@/components/painel/AcaoPublicar";
import EditorAparencia from "@/components/painel/EditorAparencia";
import Compartilhar from "@/components/painel/Compartilhar";
import EditorFotos from "@/components/painel/EditorFotos";
import EditorPresentes from "@/components/painel/EditorPresentes";
import PreviaAoVivo from "@/components/painel/PreviaAoVivo";
import PreviaConvite from "@/components/painel/PreviaConvite";
import s from "@/components/painel/painel.module.css";
import Icone, { type NomeIcone } from "@/components/plataforma/Icone";
import { conexaoDoUsuario, mercadoPagoDisponivel } from "@/lib/contaMercadoPago";
import { conectar } from "@/lib/db";
import { listarNomes } from "@/lib/formato";
import { formularioDoEvento, recebimentoDoEvento } from "@/lib/formularioEvento";
import { usuarioDaSessao } from "@/lib/painel";
import { limitesDaConta, temasPermitidos } from "@/lib/planos";
import { ROTULO_STATUS, situacaoDoEvento } from "@/lib/publicacao";
import { pagamentoPainel } from "@/lib/recebidos";
import { confirmacaoPainel, configRsvp, ROTULO_MODO_RSVP } from "@/lib/rsvp";
import { presentePainel } from "@/lib/presentes";
import { urlDoSite } from "@/lib/site";
import { ehTipoEvento, TIPOS } from "@/lib/tiposEvento";
import Confirmacao from "@/models/Confirmacao";
import Evento from "@/models/Evento";
import Pagamento from "@/models/Pagamento";
import Presente from "@/models/Presente";
import { resumoDosTemas } from "@/temas";

export const metadata: Metadata = { title: "Editar festa — Azuos Convida" };

/* As seções do editor. `curto` é o rótulo da barra de baixo, no celular.
   O grupo separa o que monta o convite do que só serve depois de publicado. */
const SECOES = [
  { chave: "dados", rotulo: "Dados da festa", curto: "Dados", icone: "lapis", grupo: "convite" },
  { chave: "fotos", rotulo: "Fotos", curto: "Fotos", icone: "foto", grupo: "convite" },
  {
    chave: "presentes",
    rotulo: "Presentes",
    curto: "Presentes",
    icone: "presente",
    grupo: "convite",
  },
  { chave: "aparencia", rotulo: "Aparência", curto: "Tema", icone: "paleta", grupo: "convite" },
  { chave: "recebimento", rotulo: "Recebimento", curto: "Receber", icone: "pix", grupo: "convite" },
  {
    chave: "previa",
    rotulo: "Prévia do convite",
    curto: "Prévia",
    icone: "olho",
    grupo: "convite",
  },
  {
    chave: "convidados",
    rotulo: "Confirmações",
    curto: "Convidados",
    icone: "pessoas",
    grupo: "festa",
  },
  {
    chave: "recebidos",
    rotulo: "Presentes recebidos",
    curto: "Recebidos",
    icone: "grafico",
    grupo: "festa",
  },
  {
    chave: "compartilhar",
    rotulo: "Compartilhar",
    curto: "Enviar",
    icone: "compartilhar",
    grupo: "festa",
  },
] as const satisfies readonly {
  chave: string;
  rotulo: string;
  curto: string;
  icone: NomeIcone;
  grupo: "convite" | "festa";
}[];

type Seccao = (typeof SECOES)[number]["chave"];

type Props = { params: { id: string }; searchParams: { aba?: string; mp?: string } };

export default async function PaginaEvento({ params, searchParams }: Props) {
  const usuario = await usuarioDaSessao();
  if (!usuario) redirect("/entrar");
  if (!isValidObjectId(params.id)) notFound();

  await conectar();
  // A consulta já inclui o anfitriaoId: ninguém abre o evento de outra pessoa.
  const doc = await Evento.findOne({ _id: params.id, anfitriaoId: usuario.id }).lean();
  if (!doc) notFound();

  const aba: Seccao = SECOES.find((x) => x.chave === searchParams.aba)?.chave ?? "dados";
  const tipo = ehTipoEvento(doc.tipo) ? doc.tipo : "festa";
  const formulario = formularioDoEvento(doc as Record<string, any>, tipo);
  const nomes = listarNomes(formulario.anfitrioes.filter(Boolean));
  const site = urlDoSite();
  const dominio = site.replace(/^https?:\/\//, "");
  // Situação de verdade (considera validade e bloqueio); `publicado` é o espelho.
  const status = situacaoDoEvento(doc as Record<string, any>);
  const publicado = status === "publicado" && !doc.bloqueado;
  const atual = SECOES.find((x) => x.chave === aba)!;

  // A prévia já é o conteúdo principal da seção Prévia: lá a coluna sai de cena.
  const comPrevia = aba !== "previa";

  const presentes =
    aba === "presentes"
      ? (await Presente.find({ eventoId: params.id }).sort({ ordem: 1, createdAt: 1 }).lean()).map(
          (p) => presentePainel(p as Record<string, any>),
        )
      : [];

  // Conta Mercado Pago do anfitrião: só a aba Recebimento precisa saber.
  const mp = {
    disponivel: mercadoPagoDisponivel(),
    conexao:
      aba === "recebimento"
        ? await conexaoDoUsuario(usuario.id)
        : { conectado: false, mpUserId: "", conectadoEm: "", producao: true },
    aviso: String(searchParams.mp ?? ""),
  };

  // Confirmações de presença: só a seção que as mostra vai ao banco.
  const confirmacoes =
    aba === "convidados"
      ? (
          await Confirmacao.find({ eventoId: params.id }).sort({ createdAt: -1 }).limit(2000).lean()
        ).map((c) => confirmacaoPainel(c as Record<string, any>))
      : [];

  const pagamentos =
    aba === "recebidos"
      ? (
          await Pagamento.find({ eventoId: params.id }).sort({ createdAt: -1 }).limit(500).lean()
        ).map((p) => pagamentoPainel(p as Record<string, any>))
      : [];

  // Limites do plano da conta. A seção Aparência precisa saber quais temas a
  // conta pode usar; a de Presentes, de quantos presentes a lista pode ter.
  const temas = resumoDosTemas();
  const limites =
    aba === "aparencia" || aba === "presentes" ? await limitesDaConta(usuario.plano) : null;
  const liberados =
    limites && aba === "aparencia"
      ? temasPermitidos(
          temas.map((x) => x.slug),
          limites,
          String(doc.tema ?? ""),
        )
      : [];
  const limitePresentes = limites?.presentes ?? null;

  const linkSecao = (chave: Seccao) => `/painel/eventos/${params.id}?aba=${chave}`;

  return (
    <>
      <header className={s.editorTopo}>
        <Link
          href="/painel"
          className={`${s.botao} ${s.fantasma} ${s.redondo}`}
          aria-label="Voltar para minhas festas"
        >
          <Icone nome="esquerda" />
        </Link>

        <span className={s.identidade}>
          <span className={s.tituloEvento}>{nomes || "Festa sem nome"}</span>
          <span className={s.subEvento}>
            {TIPOS[tipo].rotulo} · {dominio}/{doc.slug}
          </span>
        </span>

        <span className={`${s.etiqueta} ${publicado ? s.publicado : ""} ${s.soDesktop}`}>
          {ROTULO_STATUS[status]}
        </span>

        <a
          className={`${s.botao} ${s.secundario} ${s.pequeno} ${s.soDesktop}`}
          href={publicado ? `/${doc.slug}` : `/previa/${params.id}`}
          target="_blank"
          rel="noopener"
        >
          <Icone nome="olho" />
          Abrir convite
        </a>

        <AcaoPublicar eventoId={params.id} status={status} />
      </header>

      <div className={`${s.editorCorpo} ${comPrevia ? "" : s.editorCorpoSemPrevia}`}>
        <nav className={s.navSecoes} aria-label="Seções da festa">
          {SECOES.filter((x) => x.grupo === "convite").map(({ chave, rotulo, icone }) => (
            <Link
              key={chave}
              href={linkSecao(chave)}
              className={aba === chave ? s.navAtiva : ""}
              scroll={false}
            >
              <Icone nome={icone} />
              {rotulo}
            </Link>
          ))}

          <p className={s.grupoNav}>Durante a festa</p>

          {SECOES.filter((x) => x.grupo === "festa").map(({ chave, rotulo, icone }) => (
            <Link
              key={chave}
              href={linkSecao(chave)}
              className={aba === chave ? s.navAtiva : ""}
              scroll={false}
            >
              <Icone nome={icone} />
              {rotulo}
            </Link>
          ))}
        </nav>

        <main className={s.areaEditor}>
          <div>
            <h1 className={s.blocoTitulo}>{atual.rotulo}</h1>
            <p className={s.blocoAjuda}>{AJUDA[aba]}</p>
          </div>

          {aba === "dados" && (
            <AbaDados
              eventoId={params.id}
              formulario={formulario}
              slug={String(doc.slug)}
              publicado={publicado}
              urlBase={dominio}
            />
          )}

          {aba === "fotos" && <EditorFotos eventoId={params.id} fotos={formulario.fotos} />}

          {aba === "presentes" && (
            <EditorPresentes
              eventoId={params.id}
              presentes={presentes}
              tipo={tipo}
              limite={limitePresentes}
            />
          )}

          {aba === "aparencia" && (
            <EditorAparencia
              eventoId={params.id}
              temaAtual={String(doc.tema ?? "")}
              temas={temas}
              liberados={liberados}
              exemplo={{
                topo: TIPOS[tipo].rotulo,
                nome: nomes || "Sua festa",
                data: formulario.data
                  ? formulario.data.slice(0, 10).split("-").reverse().join("/")
                  : "",
              }}
            />
          )}

          {aba === "previa" && (
            <PreviaConvite eventoId={params.id} publicado={publicado} slug={String(doc.slug)} />
          )}

          {aba === "recebimento" && (
            <AbaRecebimento
              eventoId={params.id}
              recebimento={recebimentoDoEvento(doc as Record<string, any>)}
              mp={mp}
            />
          )}

          {aba === "recebidos" && <AbaRecebidos eventoId={params.id} pagamentos={pagamentos} />}

          {aba === "convidados" && (
            <AbaConfirmacoes
              eventoId={params.id}
              confirmacoes={confirmacoes}
              modo={ROTULO_MODO_RSVP[configRsvp(doc as Record<string, any>).modo]}
              prazo={formulario.rsvpPrazo.split("-").reverse().join("/")}
            />
          )}

          {aba === "compartilhar" && (
            <Compartilhar
              eventoId={params.id}
              url={`${site}/${doc.slug}`}
              publicado={publicado}
              nomes={nomes}
              slug={doc.slug}
            />
          )}
        </main>

        {comPrevia && (
          <aside className={s.colunaPrevia}>
            <div className={s.barraPrevia}>
              <span>Prévia ao vivo</span>
              <a
                className={`${s.botao} ${s.fantasma} ${s.pequeno}`}
                href={`/previa/${params.id}`}
                target="_blank"
                rel="noopener"
              >
                Abrir
              </a>
            </div>
            <div className={s.moldura}>
              <PreviaAoVivo eventoId={params.id} />
            </div>
            <p className={s.legendaPrevia}>
              É o que o convidado vê ao abrir o link. Salve as alterações para a prévia acompanhar.
            </p>
          </aside>
        )}
      </div>

      <nav className={s.barraInferior} aria-label="Seções da festa">
        {SECOES.map(({ chave, curto, icone }) => (
          <Link
            key={chave}
            href={linkSecao(chave)}
            className={aba === chave ? s.navAtiva : ""}
            scroll={false}
          >
            <Icone nome={icone} />
            {curto}
          </Link>
        ))}
      </nav>
    </>
  );
}

/** Uma linha por seção, dizendo o que ela resolve. */
const AJUDA: Record<Seccao, string> = {
  dados: "O que muda aqui aparece no convite. Nada vai para o ar antes de você publicar.",
  fotos: "Três fotos: uma no topo, uma no meio e uma no fim do convite. Todas são opcionais.",
  presentes:
    "Cada presente tem seu valor. O convidado escolhe, paga por Pix ou cartão e deixa um recado.",
  recebimento:
    "Sua chave Pix recebe direto, sem taxa. Cartão é opcional: pelo seu link de pagamento ou pela sua conta Mercado Pago.",
  aparencia:
    "Escolha o papel da festa. A prévia ao lado troca na hora e o convite publicado acompanha.",
  previa: "O convite inteiro, com o tema do evento, exatamente como o convidado recebe.",
  convidados:
    "Quem confirmou presença, quantas pessoas vêm e o recado que cada um deixou.",
  recebidos: "Quem presenteou, com qual valor e qual recado. Você confere no extrato e confirma.",
  compartilhar: "O link, o QR code e a mensagem pronta para o WhatsApp.",
};

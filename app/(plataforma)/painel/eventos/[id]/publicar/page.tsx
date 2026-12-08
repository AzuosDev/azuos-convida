// Tela de publicação do anfitrião: resumo, Pix da Azuos e comprovante no zap.
//
// Criar e editar é grátis; publicar é pago por festa. Nesta fase não há
// gateway: o anfitrião paga no Pix da Azuos, manda o comprovante no WhatsApp e
// um admin confirma em /admin/pedidos (ver lib/cobranca.ts).
import { isValidObjectId } from "mongoose";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import PainelPublicacao from "@/components/painel/PainelPublicacao";
import s from "@/components/painel/painel.module.css";
import Icone from "@/components/plataforma/Icone";
import { pixDoPedido } from "@/lib/cobranca";
import { lerConfigGeral } from "@/lib/configGeral";
import { conectar } from "@/lib/db";
import { contaMpDoEvento } from "@/lib/evento";
import { listarNomes } from "@/lib/formato";
import { usuarioDaSessao } from "@/lib/painel";
import {
  mensagemComprovante,
  planoDoEvento,
  situacaoDoEvento,
  textoValidade,
} from "@/lib/publicacao";
import { urlDoSite } from "@/lib/site";
import { ehTipoEvento, TIPOS } from "@/lib/tiposEvento";
import { pendenciasParaPublicar } from "@/lib/validacaoEvento";
import Evento from "@/models/Evento";
import Usuario from "@/models/Usuario";

export const metadata: Metadata = { title: "Publicar convite — Azuos Convida" };

type Props = { params: { id: string } };

export default async function PaginaPublicar({ params }: Props) {
  const usuario = await usuarioDaSessao();
  if (!usuario) redirect("/entrar");
  if (!isValidObjectId(params.id)) notFound();

  await conectar();
  // A consulta já inclui o anfitriaoId: ninguém publica o evento de outra pessoa.
  const doc = await Evento.findOne({ _id: params.id, anfitriaoId: usuario.id }).lean();
  if (!doc) notFound();

  const [config, conta, contaMp] = await Promise.all([
    lerConfigGeral(),
    Usuario.findById(usuario.id).select("telefone").lean(),
    // Modo "mercadopago" sem conta conectada é pendência: o convite iria ao ar
    // com um botão de pagar que não abre nada.
    contaMpDoEvento(doc as Record<string, any>),
  ]);

  const tipo = ehTipoEvento(doc.tipo) ? doc.tipo : "festa";
  const plano = await planoDoEvento({ tipo, planoContratado: doc.planoContratado });
  const status = situacaoDoEvento(doc as Record<string, any>);
  const nomes = listarNomes((doc.anfitrioes ?? []).filter(Boolean));
  const titulo = nomes || String(doc.titulo || "Festa sem nome");
  const site = urlDoSite();
  const url = `${site}/${doc.slug}`;

  // O valor é sempre o do plano no servidor: o navegador nunca manda preço.
  // null = a Azuos ainda não definiu o preço deste plano; a tela diz isso em
  // vez de mostrar um número.
  const valor =
    status === "rascunho"
      ? plano.preco
      : doc.valor == null
        ? plano.preco
        : Number(doc.valor);
  const codigoPedido = String(doc.codigoPedido || "");

  return (
    <>
      <header className={s.editorTopo}>
        <Link
          href={`/painel/eventos/${params.id}`}
          className={`${s.botao} ${s.fantasma} ${s.redondo}`}
          aria-label="Voltar para a festa"
        >
          <Icone nome="esquerda" />
        </Link>

        <span className={s.identidade}>
          <span className={s.tituloEvento}>Publicar convite</span>
          <span className={s.subEvento}>
            {titulo} · {TIPOS[tipo].rotulo}
          </span>
        </span>
      </header>

      <main className={s.folha}>
        <PainelPublicacao
          eventoId={params.id}
          titulo={titulo}
          rotuloTipo={TIPOS[tipo].rotulo}
          url={url}
          status={status}
          planoNome={plano.nome}
          planoResumo={plano.resumo}
          valor={valor}
          codigoPedido={codigoPedido}
          pix={pixDoPedido(config, valor ?? 0, codigoPedido)}
          mensagem={
            codigoPedido && valor !== null
              ? mensagemComprovante({
                  codigoPedido,
                  titulo,
                  tipo,
                  plano: plano.nome,
                  valor,
                  url,
                })
              : ""
          }
          telefone={String(conta?.telefone ?? "")}
          whatsappAzuos={config.whatsappAzuos}
          prazoHoras={config.prazoPublicacaoHoras}
          pendencias={pendenciasParaPublicar(doc as Record<string, any>, contaMp)}
          validade={textoValidade(doc.expiraEm)}
          diasAposEvento={config.diasAposEvento}
        />
      </main>
    </>
  );
}

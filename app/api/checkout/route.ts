import { isValidObjectId } from "mongoose";
import { NextResponse } from "next/server";
import { conectar } from "@/lib/db";
import { buscarEventoPublicado } from "@/lib/evento";
import { valorComAcrescimo } from "@/lib/formato";
import { urlDoSite } from "@/lib/site";
import Presente from "@/models/Presente";

const LIVRE = "__livre__";
const VALOR_MAXIMO = 50000;

// Cria a cobrança no Mercado Pago (Checkout Pro).
// Na Fase 3 o token passa a ser o do anfitrião (OAuth); por enquanto é o do .env.
export async function POST(req: Request) {
  const token = process.env.MP_ACCESS_TOKEN;
  if (!token) return NextResponse.json({ erro: "Pagamento não configurado." }, { status: 500 });

  const corpo = await req.json().catch(() => ({}) as Record<string, unknown>);
  const slug = String(corpo.slug ?? "").trim().toLowerCase();
  const presenteId = String(corpo.presenteId ?? "").trim();
  const convidado = String(corpo.nome ?? "").trim().slice(0, 80);
  const mensagem = String(corpo.recado ?? "").trim().slice(0, 240);

  if (convidado.length < 2) return NextResponse.json({ erro: "Informe seu nome." }, { status: 400 });

  const evento = await buscarEventoPublicado(slug);
  if (!evento) return NextResponse.json({ erro: "Evento não encontrado." }, { status: 404 });

  // O valor é SEMPRE resolvido no servidor — nunca confiamos no preço vindo do navegador.
  let titulo: string;
  let valor: number;

  if (presenteId === LIVRE) {
    valor = Math.round(Number(corpo.valorLivre) * 100) / 100;
    if (!evento.valorLivre.ativo || !(valor >= evento.valorLivre.minimo) || valor > VALOR_MAXIMO)
      return NextResponse.json({ erro: "Valor inválido." }, { status: 400 });
    titulo = "Presente com valor livre";
  } else {
    if (!isValidObjectId(presenteId))
      return NextResponse.json({ erro: "Presente não encontrado." }, { status: 404 });

    await conectar();
    const presente = await Presente.findOne({
      _id: presenteId,
      eventoId: evento.id,
      ativo: true,
    }).lean();
    if (!presente) return NextResponse.json({ erro: "Presente não encontrado." }, { status: 404 });
    titulo = String(presente.nome);
    valor = Number(presente.valor);
  }

  valor = valorComAcrescimo(valor, evento.acrescimoPercentual);

  const site = urlDoSite();

  const preferencia = {
    items: [
      {
        id: presenteId,
        title: `${titulo} - ${evento.titulo}`.slice(0, 250),
        description: `De: ${convidado}${mensagem ? ` | Recado: ${mensagem}` : ""}`.slice(0, 250),
        quantity: 1,
        currency_id: "BRL",
        unit_price: valor,
      },
    ],
    payer: { name: convidado },
    payment_methods: {
      // só Pix e crédito
      excluded_payment_types: [{ id: "ticket" }, { id: "atm" }, { id: "debit_card" }],
      installments: 12,
    },
    back_urls: {
      success: `${site}/${evento.slug}/obrigado`,
      pending: `${site}/${evento.slug}/obrigado?status=pendente`,
      failure: `${site}/${evento.slug}/presentes`,
    },
    auto_return: "approved",
    external_reference: `${evento.slug}|${presenteId}|${convidado}`.slice(0, 250),
    metadata: { eventoId: evento.id, slug: evento.slug, presenteId, convidado, recado: mensagem },
    statement_descriptor: "AZUOSCONVIDA",
  };

  const resposta = await fetch("https://api.mercadopago.com/checkout/preferences", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(preferencia),
  });
  const dados = await resposta.json();

  if (!resposta.ok) {
    console.error("Mercado Pago:", dados);
    return NextResponse.json({ erro: "Não foi possível gerar o pagamento." }, { status: 502 });
  }

  // Credenciais de teste retornam sandbox_init_point
  const url = token.startsWith("TEST-") ? dados.sandbox_init_point || dados.init_point : dados.init_point;
  return NextResponse.json({ url });
}

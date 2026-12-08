import { NextResponse } from "next/server";
import { evento, nomesCasal, valorComAcrescimo } from "@/config/evento";

// Cria a cobrança no Mercado Pago (Checkout Pro) usando o token da conta DOS NOIVOS.
// O dinheiro cai direto na conta Mercado Pago deles.
export async function POST(req: Request) {
  const token = process.env.MP_ACCESS_TOKEN;
  if (!token) return NextResponse.json({ erro: "Pagamento não configurado." }, { status: 500 });

  const { presenteId, nome, recado, valorLivre } = await req.json().catch(() => ({}));
  const convidado = String(nome || "").trim().slice(0, 80);
  const mensagem = String(recado || "").trim().slice(0, 240);
  if (convidado.length < 2) return NextResponse.json({ erro: "Informe seu nome." }, { status: 400 });

  // Valor sempre validado no servidor (nunca confiar no valor enviado pelo navegador)
  let titulo: string;
  let valor: number;
  if (presenteId === "__livre__") {
    valor = Math.round(Number(valorLivre) * 100) / 100;
    if (!evento.valorLivre.ativo || !(valor >= evento.valorLivre.minimo) || valor > 50000)
      return NextResponse.json({ erro: "Valor inválido." }, { status: 400 });
    titulo = "Presente com valor livre";
  } else {
    const p = evento.presentes.find((x) => x.id === presenteId);
    if (!p) return NextResponse.json({ erro: "Presente não encontrado." }, { status: 404 });
    titulo = p.nome;
    valor = p.valor;
  }
  valor = valorComAcrescimo(valor);

  const site = (process.env.SITE_URL || new URL(req.url).origin).replace(/\/$/, "");

  const preferencia = {
    items: [
      {
        id: String(presenteId),
        title: `${titulo} - Casamento ${nomesCasal}`,
        description: `De: ${convidado}${mensagem ? ` | Recado: ${mensagem}` : ""}`.slice(0, 250),
        quantity: 1,
        currency_id: "BRL",
        unit_price: valor,
      },
    ],
    payer: { name: convidado },
    payment_methods: {
      excluded_payment_types: [{ id: "ticket" }, { id: "atm" }, { id: "debit_card" }], // só Pix e crédito
      installments: 12,
    },
    back_urls: {
      success: `${site}/obrigado`,
      pending: `${site}/obrigado?status=pendente`,
      failure: `${site}/presentes`,
    },
    auto_return: "approved",
    external_reference: `${presenteId}|${convidado}`.slice(0, 250),
    metadata: { convidado, recado: mensagem, presente: titulo },
    statement_descriptor: "CASAMENTO",
  };

  const r = await fetch("https://api.mercadopago.com/checkout/preferences", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(preferencia),
  });
  const d = await r.json();
  if (!r.ok) {
    console.error("Mercado Pago:", d);
    return NextResponse.json({ erro: "Não foi possível gerar o pagamento." }, { status: 502 });
  }

  // Credenciais de teste retornam sandbox_init_point
  const url = token.startsWith("TEST-") ? d.sandbox_init_point || d.init_point : d.init_point;
  return NextResponse.json({ url });
}

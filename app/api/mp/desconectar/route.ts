// O anfitrião desliga a conta Mercado Pago da Azuos.
//
// Os tokens saem do banco na hora. Os eventos no modo "mercadopago" param de
// aceitar cartão (o provedor passa a não estar configurado — ver lib/cartao.ts)
// e, se não houver chave Pix, o convite deixa de poder ser publicado.
import { NextResponse } from "next/server";
import { desconectarConta } from "@/lib/contaMercadoPago";
import { executar, exigirUsuario } from "@/lib/painel";

export async function POST() {
  return executar(async () => {
    const usuario = await exigirUsuario();
    await desconectarConta(usuario.id);
    return NextResponse.json({ ok: true });
  });
}

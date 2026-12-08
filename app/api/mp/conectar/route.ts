// Começo do OAuth: manda o anfitrião autorizar a Azuos no Mercado Pago.
//
// É um GET aberto no navegador (link do painel), não um fetch: a resposta é um
// redirecionamento para a tela do Mercado Pago. Dois segredos de uma vez só
// viajam em cookie httpOnly e voltam em /api/mp/callback:
//   mp_estado      — contra CSRF (e carrega o evento de onde o anfitrião saiu)
//   mp_verificador — o PKCE, que impede um `code` roubado de virar token.
import { isValidObjectId } from "mongoose";
import { NextResponse } from "next/server";
import { mercadoPagoDisponivel } from "@/lib/contaMercadoPago";
import { parDePkce, textoAleatorio, urlDeAutorizacao } from "@/lib/mercadopago";
import { usuarioDaSessao } from "@/lib/painel";
import { urlDoSite } from "@/lib/site";
import { destinoPainel } from "../destinoPainel";

export const dynamic = "force-dynamic";

/** Minutos que o anfitrião tem para concluir a autorização. */
const VALIDADE_MINUTOS = 10;

export async function GET(req: Request) {
  const url = new URL(req.url);
  const eventoId = String(url.searchParams.get("evento") ?? "");

  const usuario = await usuarioDaSessao();
  if (!usuario) {
    const entrar = new URL("/entrar", urlDoSite());
    entrar.searchParams.set("callbackUrl", "/painel");
    return NextResponse.redirect(entrar);
  }

  if (!mercadoPagoDisponivel())
    return NextResponse.redirect(destinoPainel(eventoId, "indisponivel"));

  const estado = textoAleatorio();
  const { verificador, desafio } = parDePkce();

  const resposta = NextResponse.redirect(urlDeAutorizacao({ estado, desafio }));
  const cookie = {
    httpOnly: true,
    secure: urlDoSite().startsWith("https://"),
    sameSite: "lax" as const,
    path: "/api/mp",
    maxAge: VALIDADE_MINUTOS * 60,
  };

  // O evento viaja junto com o estado: o callback não recebe query nossa.
  resposta.cookies.set("mp_estado", `${estado}:${isValidObjectId(eventoId) ? eventoId : ""}`, cookie);
  resposta.cookies.set("mp_verificador", verificador, cookie);
  return resposta;
}

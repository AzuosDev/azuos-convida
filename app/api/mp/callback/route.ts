// Volta do Mercado Pago: troca o `code` pelos tokens do anfitrião e guarda.
//
// Confere três coisas antes de salvar: quem voltou está logado, o `state` é o
// mesmo que saiu no cookie (CSRF) e o PKCE fecha. Qualquer tropeço volta para
// o painel com um aviso em vez de uma tela de erro — o anfitrião só clica de
// novo em "Conectar Mercado Pago".
import { NextResponse } from "next/server";
import { salvarConexao } from "@/lib/contaMercadoPago";
import { trocarCodigoPorTokens } from "@/lib/mercadopago";
import { usuarioDaSessao } from "@/lib/painel";
import { urlDoSite } from "@/lib/site";
import { destinoPainel, type AvisoMp } from "../destinoPainel";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = String(url.searchParams.get("code") ?? "");
  const estadoRecebido = String(url.searchParams.get("state") ?? "");

  // O cookie guarda "estado:eventoId" (ver /api/mp/conectar).
  const [estadoSalvo, eventoId = ""] = lerCookie(req, "mp_estado").split(":");
  const verificador = lerCookie(req, "mp_verificador");

  const voltar = (aviso: AvisoMp) => {
    const resposta = NextResponse.redirect(destinoPainel(eventoId, aviso));
    // Os dois cookies são de uma vez só: saem daqui em qualquer desfecho.
    resposta.cookies.delete({ name: "mp_estado", path: "/api/mp" });
    resposta.cookies.delete({ name: "mp_verificador", path: "/api/mp" });
    return resposta;
  };

  const usuario = await usuarioDaSessao();
  if (!usuario) {
    const entrar = new URL("/entrar", urlDoSite());
    entrar.searchParams.set("callbackUrl", "/painel");
    return NextResponse.redirect(entrar);
  }

  // O anfitrião desistiu na tela do Mercado Pago.
  if (url.searchParams.get("error")) return voltar("recusado");

  if (!code || !estadoSalvo || !estadoRecebido || estadoSalvo !== estadoRecebido)
    return voltar("erro");

  try {
    const tokens = await trocarCodigoPorTokens(code, verificador);
    await salvarConexao(usuario.id, tokens);
    return voltar("conectado");
  } catch (erro) {
    console.error("Mercado Pago callback:", erro);
    return voltar("erro");
  }
}

/** Lê um cookie do cabeçalho da requisição (sem depender do next/headers). */
function lerCookie(req: Request, nome: string) {
  const bruto = String(req.headers.get("cookie") ?? "");
  for (const parte of bruto.split(";")) {
    const [chave, ...resto] = parte.trim().split("=");
    if (chave === nome) return decodeURIComponent(resto.join("="));
  }
  return "";
}

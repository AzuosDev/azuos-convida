import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AssistenteNovoEvento from "@/components/painel/AssistenteNovoEvento";
import { conexaoDoUsuario, mercadoPagoDisponivel } from "@/lib/contaMercadoPago";
import { recebimentoDoEvento } from "@/lib/formularioEvento";
import { usuarioDaSessao } from "@/lib/painel";
import { limitesDaConta, temasPermitidos } from "@/lib/planos";
import { urlDoSite } from "@/lib/site";
import { resumoDosTemas } from "@/temas";

export const metadata: Metadata = { title: "Nova festa — Azuos Convida" };

// O assistente monta a tela inteira: trilha de passos no topo, folha no meio e
// a barra de ação fixa embaixo. Por isso nenhuma caixa envolve ele aqui.
export default async function PaginaNovoEvento({
  searchParams,
}: {
  searchParams: { mp?: string };
}) {
  const usuario = await usuarioDaSessao();
  if (!usuario) redirect("/entrar");

  const urlBase = urlDoSite().replace(/^https?:\/\//, "");
  const temas = resumoDosTemas();
  // Limites do plano da conta: os temas que ela pode escolher e o tamanho da lista.
  const limites = await limitesDaConta(usuario.plano);
  const temasLiberados = temasPermitidos(
    temas.map((t) => t.slug),
    limites,
  );

  return (
    <AssistenteNovoEvento
      urlBase={urlBase}
      temas={temas}
      temasLiberados={temasLiberados}
      limitePresentes={limites.presentes}
      recebimentoInicial={recebimentoDoEvento({})}
      mp={{
        disponivel: mercadoPagoDisponivel(),
        conexao: await conexaoDoUsuario(usuario.id),
        aviso: String(searchParams.mp ?? ""),
      }}
    />
  );
}

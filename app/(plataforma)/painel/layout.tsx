import { redirect } from "next/navigation";
import s from "@/components/painel/painel.module.css";
import { usuarioDaSessao } from "@/lib/painel";

// Shell do painel: só confere a sessão e abre o palco de largura cheia.
// Cada tela monta o próprio topo — a lista tem a barra da marca, o assistente
// tem a trilha de passos e o editor tem a barra do evento. Assim nunca ficam
// duas barras empilhadas na mesma tela.
export default async function LayoutPainel({ children }: { children: React.ReactNode }) {
  // O middleware já barra quem não está logado; aqui é a segunda trava.
  const usuario = await usuarioDaSessao();
  if (!usuario) redirect("/entrar");

  return <div className={s.appPagina}>{children}</div>;
}

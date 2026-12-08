import { redirect } from "next/navigation";
import BotaoSair from "@/components/painel/BotaoSair";
import s from "@/components/painel/painel.module.css";
import LogoAzuosConvida from "@/components/plataforma/LogoAzuosConvida";
import { contaBloqueada, usuarioDaSessao } from "@/lib/painel";

// Shell do painel: só confere a sessão e abre o palco de largura cheia.
// Cada tela monta o próprio topo — a lista tem a barra da marca, o assistente
// tem a trilha de passos e o editor tem a barra do evento. Assim nunca ficam
// duas barras empilhadas na mesma tela.
export default async function LayoutPainel({ children }: { children: React.ReactNode }) {
  // O middleware já barra quem não está logado; aqui é a segunda trava.
  const usuario = await usuarioDaSessao();
  if (!usuario) redirect("/entrar");

  // Conta bloqueada pelo admin: o painel não abre, mas a pessoa entende o porquê.
  const motivo = await contaBloqueada(usuario.id);
  if (motivo) {
    return (
      <div className={s.appPagina}>
        <header className={s.barraTopo}>
          <LogoAzuosConvida tamanho={28} />
          <span className={s.espaco} />
          <BotaoSair />
        </header>
        <main className={s.folha}>
          <h1 className={`${s.titulo} ${s.tituloMedio}`}>Conta bloqueada</h1>
          <p className={s.aviso}>{motivo}</p>
          <p className={s.subtitulo}>
            Seus convites saíram do ar por enquanto. Fale com o suporte da Azuos para resolver.
          </p>
        </main>
      </div>
    );
  }

  return <div className={s.appPagina}>{children}</div>;
}

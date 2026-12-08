// Barra de topo do painel: marca à esquerda, quem está logado à direita.
// Fica colada no alto e deixa o fundo passar embaçado por baixo.
import Link from "next/link";
import AlternarTema from "@/components/plataforma/AlternarTema";
import LogoAzuosConvida from "@/components/plataforma/LogoAzuosConvida";
import BotaoSair from "./BotaoSair";
import s from "./painel.module.css";

export default function BarraTopoPainel({ nome }: { nome: string }) {
  return (
    <header className={s.barraTopo}>
      <Link href="/painel" className={s.marca} aria-label="Azuos Convida — minhas festas">
        <LogoAzuosConvida tamanho={28} />
      </Link>
      <span className={s.espaco} />
      <span className={`${s.chip} ${s.soDesktop}`}>{nome}</span>
      <AlternarTema />
      <BotaoSair />
    </header>
  );
}

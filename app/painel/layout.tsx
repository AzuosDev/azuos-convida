import Link from "next/link";
import { redirect } from "next/navigation";
import BotaoSair from "@/components/painel/BotaoSair";
import "@/components/painel/fontes";
import s from "@/components/painel/painel.module.css";
import { usuarioDaSessao } from "@/lib/painel";

export default async function LayoutPainel({ children }: { children: React.ReactNode }) {
  // O middleware já barra quem não está logado; aqui é a segunda trava.
  const usuario = await usuarioDaSessao();
  if (!usuario) redirect("/entrar");

  const primeiroNome = (usuario.nome || usuario.email).split(" ")[0];

  return (
    <div className={s.pagina}>
      <header className={s.topo}>
        <Link href="/painel" className={s.marca}>
          Azuos Convida
        </Link>
        <div className={s.usuario}>
          <span>{primeiroNome}</span>
          <BotaoSair />
        </div>
      </header>
      {children}
    </div>
  );
}

// Topo do painel admin: marca, quem está logado e as abas das seções.
// A navegação é só link — nenhuma tela do admin depende de JavaScript para abrir.
import Link from "next/link";
import BotaoSair from "@/components/painel/BotaoSair";
import pa from "@/components/painel/painel.module.css";
import AlternarTema from "@/components/plataforma/AlternarTema";
import Icone, { type NomeIcone } from "@/components/plataforma/Icone";
import LogoAzuosConvida from "@/components/plataforma/LogoAzuosConvida";
import { pedidosAguardando } from "@/lib/adminDados";
import s from "./admin.module.css";

export type SecaoAdmin =
  | "geral"
  | "pedidos"
  | "anfitrioes"
  | "eventos"
  | "financeiro"
  | "planos"
  | "ajustes"
  | "registro";

const ABAS: { secao: SecaoAdmin; rotulo: string; href: string; icone: NomeIcone }[] = [
  { secao: "geral", rotulo: "Visão geral", href: "/admin", icone: "grafico" },
  { secao: "pedidos", rotulo: "Pedidos", href: "/admin/pedidos", icone: "pix" },
  { secao: "anfitrioes", rotulo: "Anfitriões", href: "/admin/anfitrioes", icone: "pessoas" },
  { secao: "eventos", rotulo: "Eventos", href: "/admin/eventos", icone: "festa" },
  { secao: "financeiro", rotulo: "Financeiro", href: "/admin/financeiro", icone: "cartao" },
  { secao: "planos", rotulo: "Planos e preços", href: "/admin/planos", icone: "taca" },
  { secao: "ajustes", rotulo: "Ajustes", href: "/admin/ajustes", icone: "escudo" },
  { secao: "registro", rotulo: "Registro", href: "/admin/registro", icone: "relogio" },
];

// Componente de servidor: o contador de pedidos é lido aqui, para toda tela do
// admin mostrar a mesma fila sem precisar passar o número.
export default async function BarraTopoAdmin({
  secao,
  nome,
}: {
  secao: SecaoAdmin;
  nome: string;
}) {
  const pedidos = await pedidosAguardando();

  return (
    <>
      <header className={pa.barraTopo}>
        <Link href="/admin" className={pa.marca} aria-label="Azuos Convida — admin">
          <LogoAzuosConvida tamanho={26} />
        </Link>
        <span className={`${pa.chip} ${pa.chipRoxo}`}>
          <Icone nome="escudo" />
          Admin
        </span>
        <span className={pa.espaco} />
        <span className={`${pa.chip} ${pa.soDesktop}`}>{nome}</span>
        <Link href="/painel" className={`${pa.botao} ${pa.fantasma} ${pa.pequeno}`}>
          Meu painel
        </Link>
        <AlternarTema />
        <BotaoSair />
      </header>

      <nav className={s.nav} aria-label="Seções do admin">
        {ABAS.map((aba) => (
          <Link
            key={aba.secao}
            href={aba.href}
            className={`${s.aba} ${aba.secao === secao ? s.abaAtiva : ""}`}
            aria-current={aba.secao === secao ? "page" : undefined}
          >
            <Icone nome={aba.icone} />
            {aba.rotulo}
            {aba.secao === "pedidos" && pedidos > 0 && <b className={s.contador}>{pedidos}</b>}
          </Link>
        ))}
      </nav>
    </>
  );
}

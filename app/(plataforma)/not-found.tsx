// 404 das telas da plataforma, com a identidade visual da marca.
import Link from "next/link";
import s from "@/components/painel/painel.module.css";
import LogoAzuosConvida from "@/components/plataforma/LogoAzuosConvida";
import RodapeAzuos from "@/components/plataforma/RodapeAzuos";

export default function NaoEncontrado() {
  return (
    <>
      <header className={s.barraTopo}>
        <Link href="/" aria-label="Azuos Convida">
          <LogoAzuosConvida tamanho={28} />
        </Link>
      </header>

      <main className={s.folha}>
        <h1 className={`${s.titulo} ${s.tituloMedio}`}>Página não encontrada</h1>
        <p className={s.subtitulo}>
          O endereço que você abriu não existe ou saiu do ar. Confira o link do convite com quem
          enviou.
        </p>
        <Link href="/" className={`${s.botao} ${s.secundario}`} style={{ alignSelf: "flex-start" }}>
          Voltar para o início
        </Link>
      </main>

      <RodapeAzuos />
    </>
  );
}

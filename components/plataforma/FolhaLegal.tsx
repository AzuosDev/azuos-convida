// Moldura das páginas legais (/termos e /privacidade).
//
// Mesma folha estreita da plataforma (`folha`, --az-largura-folha) e as mesmas
// classes de painel.module.css: nada de CSS novo só para texto corrido. O aviso
// de rascunho fica no alto, antes do primeiro parágrafo, porque o texto ainda
// precisa passar por revisão jurídica.
import Link from "next/link";
import AlternarTema from "@/components/plataforma/AlternarTema";
import LogoAzuosConvida from "@/components/plataforma/LogoAzuosConvida";
import s from "@/components/painel/painel.module.css";

export type Clausula = { titulo: string; paragrafos: string[] };

export default function FolhaLegal({
  titulo,
  resumo,
  atualizado,
  clausulas,
}: {
  titulo: string;
  resumo: string;
  /** Data da última revisão do texto, por extenso. */
  atualizado: string;
  clausulas: Clausula[];
}) {
  return (
    <>
      <header className={s.barraTopo}>
        <Link href="/" className={s.marca} aria-label="Azuos Convida — início">
          <LogoAzuosConvida tamanho={28} />
        </Link>
        <span className={s.espaco} />
        <AlternarTema />
        <Link href="/entrar" className={`${s.botao} ${s.fantasma} ${s.pequeno}`}>
          Entrar
        </Link>
      </header>

      <main className={s.folha}>
        <div>
          <h1 className={`${s.titulo} ${s.tituloMedio}`}>{titulo}</h1>
          <p className={s.subtitulo}>{resumo}</p>
        </div>

        <p className={s.aviso}>
          <b>Rascunho em revisão jurídica.</b> Este texto foi escrito para explicar como o Azuos
          Convida funciona hoje e ainda será revisado por advogado. Enquanto estiver assim, vale
          como informação — não como contrato fechado. Dúvida ou pedido: fale com a gente.
        </p>

        <p className={s.rotuloSecao}>Última revisão: {atualizado}</p>

        {clausulas.map(({ titulo: tituloClausula, paragrafos }) => (
          <section key={tituloClausula} className={s.campos}>
            <h2 className={s.secaoTitulo}>{tituloClausula}</h2>
            {paragrafos.map((texto) => (
              <p key={texto.slice(0, 40)} className={s.subtitulo}>
                {texto}
              </p>
            ))}
          </section>
        ))}

        <hr className={s.separa} />

        <p className={s.ajuda}>
          Azuos Convida é um produto da Azuos Dev. Veja também{" "}
          <Link href={titulo.startsWith("Termos") ? "/privacidade" : "/termos"} className={s.textual}>
            {titulo.startsWith("Termos") ? "a política de privacidade" : "os termos de uso"}
          </Link>
          .
        </p>
      </main>
    </>
  );
}

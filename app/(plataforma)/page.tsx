import type { Metadata } from "next";
import Link from "next/link";
import { IconeCartao, IconeCoracaoLinha, IconePresenteLinha } from "@/components/Icones";
import LogoAzuosConvida from "@/components/plataforma/LogoAzuosConvida";
import AlternarTema from "@/components/plataforma/AlternarTema";
import RodapeAzuos from "@/components/plataforma/RodapeAzuos";
import pa from "@/components/painel/painel.module.css";
import { TIPOS, TIPOS_EVENTO } from "@/lib/tiposEvento";
import { metadataPlataforma } from "./metadataPlataforma";
import s from "./page.module.css";

export const metadata: Metadata = metadataPlataforma(
  "Azuos Convida — convite digital com lista de presentes",
  "Monte o convite, envie o link e receba os presentes por Pix ou cartão direto na sua conta. Para casamento, aniversário, chá de bebê, chá de panela, formatura e festa."
);

// Landing page definitiva entra na Fase 6 do PROMPTS.md.
export default function Inicio() {
  return (
    <div className={s.inicio}>
      <header className={s.capa}>
        <div className={s.cantoTema}>
          <AlternarTema />
        </div>
        <div className={s.capaConteudo}>
          <LogoAzuosConvida tamanho={44} />
          <h1 className={s.titulo}>
            Seu convite digital, com <em>lista de presentes</em> que recebe de verdade
          </h1>
          <p className={s.texto}>
            Monte o convite, envie o link e receba os presentes por Pix ou cartão — direto na sua
            conta.
          </p>
          <p className={s.endereco}>
            azuosconvida.com.br/<b>seu-evento</b>
          </p>
        </div>
      </header>

      <main className={s.corpo}>
        <div className={s.pontos}>
          <div className={s.ponto}>
            <span className={s.pontoIcone}>
              <IconeCartao />
            </span>
            <div>
              <p className={s.pontoNome}>Um convite bonito em minutos</p>
              <p className={s.pontoTexto}>
                Fotos, data, local e recado. Feito para abrir no celular, do jeito que seus
                convidados vão ver.
              </p>
            </div>
          </div>

          <div className={s.ponto}>
            <span className={s.pontoIcone}>
              <IconePresenteLinha />
            </span>
            <div>
              <p className={s.pontoNome}>Lista de presentes que já vem paga</p>
              <p className={s.pontoTexto}>
                Cada presente tem seu valor. O convidado escolhe, paga no Pix ou no cartão e deixa um
                recado.
              </p>
            </div>
          </div>

          <div className={s.ponto}>
            <span className={s.pontoIcone}>
              <IconeCoracaoLinha />
            </span>
            <div>
              <p className={s.pontoNome}>O dinheiro cai na sua conta</p>
              <p className={s.pontoTexto}>
                Você conecta sua conta Mercado Pago e recebe direto, sem passar por ninguém no meio.
              </p>
            </div>
          </div>
        </div>

        <div className={s.ocasioes}>
          {TIPOS_EVENTO.map((tipo) => (
            <span key={tipo} className={s.ocasiao}>
              {TIPOS[tipo].rotulo}
            </span>
          ))}
        </div>

        <div className={s.acoes}>
          <Link href="/cadastrar" className={pa.botao}>
            Criar meu convite
          </Link>
          <Link href="/entrar" className={`${pa.botao} ${pa.secundario}`}>
            Já tenho conta
          </Link>
        </div>
      </main>

      <RodapeAzuos />
    </div>
  );
}

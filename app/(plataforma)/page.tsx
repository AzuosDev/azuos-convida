import type { Metadata } from "next";
import Link from "next/link";
import pa from "@/components/painel/painel.module.css";
import { MiniConvite, PALETA_DO_TIPO } from "@/components/plataforma/ArteConvite";
import AlternarTema from "@/components/plataforma/AlternarTema";
import Icone, { type NomeIcone } from "@/components/plataforma/Icone";
import LogoAzuosConvida from "@/components/plataforma/LogoAzuosConvida";
import { lerConfigGeral } from "@/lib/configGeral";
import { listarPlanos, textoLimite, textoPreco } from "@/lib/planos";
import { TIPOS, TIPOS_EVENTO, type TipoEvento } from "@/lib/tiposEvento";
import { listaDeTemas } from "@/temas";
import { metadataPlataforma } from "./metadataPlataforma";
import s from "./page.module.css";

export const metadata: Metadata = metadataPlataforma(
  "Azuos Convida — convite digital com lista de presentes",
  "Monte o convite, envie o link e receba os presentes por Pix ou cartão direto na sua conta. Para casamento, aniversário, chá de bebê, chá de panela, formatura e festa.",
);

// A landing lê os planos do banco (model ConfigPlano), então é renderizada a
// cada visita: o que o admin salvar em /admin/planos aparece na hora, e o
// build na Vercel não depende do MongoDB para gerar esta página.
export const dynamic = "force-dynamic";

/** Um ícone por tipo de festa, para a faixa de ocasiões. */
const ICONE_DO_TIPO: Record<TipoEvento, NomeIcone> = {
  casamento: "coracao",
  aniversario: "festa",
  "cha-de-bebe": "presente",
  "cha-de-panela": "casa",
  formatura: "taca",
  festa: "envelope",
};

export default async function Inicio() {
  // Os planos vêm do banco (model ConfigPlano), editáveis em /admin/planos.
  // O prazo do convite no ar também: é o ajuste `diasAposEvento` do admin.
  const [planos, config] = await Promise.all([
    listarPlanos().then((lista) => lista.filter((p) => p.ativo)),
    lerConfigGeral(),
  ]);

  // Perguntas do FAQ. Nenhuma resposta inventa número: o prazo vem do ajuste do
  // admin e a quantidade de temas, do registro em temas/index.ts.
  const PERGUNTAS = [
    {
      pergunta: "O presente por Pix cai na minha conta?",
      resposta:
        "Cai. O convidado paga no seu Pix ou na sua conta Mercado Pago, e o valor entra direto para você, com o recado dele junto. O dinheiro não passa pela Azuos nem fica parado aqui esperando repasse.",
    },
    {
      pergunta: "Quanto tempo o convite fica no ar?",
      resposta: `Da publicação até ${config.diasAposEvento} dias depois da data da festa — tempo de os convidados verem as fotos e de você conferir os presentes com calma. Depois disso o link sai do ar e a sua lista de recebidos continua no painel.`,
    },
    {
      pergunta: "Posso trocar o tema depois de publicar?",
      resposta: `Pode, quantas vezes quiser. São ${listaDeTemas.length} temas na seção Aparência do editor: você escolhe, vê a prévia na hora e salva. Quem abrir o link depois disso já vê o convite novo — o endereço continua o mesmo.`,
    },
    {
      pergunta: "Preciso pagar para montar o convite?",
      resposta:
        "Não. Montar, trocar as fotos, mexer na lista de presentes e mostrar a prévia para quem está ajudando é de graça. O pagamento é só para publicar o link da festa.",
    },
  ];

  return (
    <div className={s.inicio}>
      <header className={s.barra}>
        <LogoAzuosConvida tamanho={28} />
        <span className={s.espaco} />
        <a className={s.linkTopo} href="#como-funciona">
          Como funciona
        </a>
        <a className={s.linkTopo} href="#planos">
          Planos
        </a>
        <AlternarTema />
        <Link href="/entrar" className={`${pa.botao} ${pa.fantasma} ${pa.pequeno} ${s.linkEntrar}`}>
          Entrar
        </Link>
        <Link href="/cadastrar" className={`${pa.botao} ${pa.pequeno}`}>
          Criar convite
        </Link>
      </header>

      <main>
        {/* ------------------------------ herói ------------------------------ */}
        <section className={s.heroi}>
          <div className={s.heroiGrade}>
            <div>
              <h1 className={s.titulo}>
                O convite que todo mundo abre — e a lista de presentes que <em>cai na sua conta</em>
                .
              </h1>
              <p className={s.texto}>
                Monte o convite da sua festa em alguns minutos, mande o link pelo WhatsApp e receba
                os presentes por Pix ou cartão direto na sua conta Mercado Pago. Sem intermediário
                segurando o dinheiro.
              </p>

              <div className={s.acoes}>
                <Link href="/cadastrar" className={pa.botao}>
                  Criar meu convite
                  <Icone nome="direita" />
                </Link>
                <a
                  href="/helena-e-rafael"
                  className={`${pa.botao} ${pa.fantasma}`}
                  target="_blank"
                  rel="noopener"
                >
                  <Icone nome="olho" />
                  Ver um convite de exemplo
                </a>
              </div>

              <div className={s.prova}>
                <span>
                  <Icone nome="pix" /> Pix cai na hora
                </span>
                <span>
                  <Icone nome="escudo" /> Mercado Pago no seu nome
                </span>
                <span>
                  <Icone nome="raio" /> No ar em minutos
                </span>
              </div>
            </div>

            <div className={s.heroiArte}>
              <div className={s.aparelho}>
                <div className={s.aparelhoTela}>
                  {/* Ilustração do convite: o convite de verdade usa o tema do evento. */}
                  <div className={s.conviteExemplo} aria-hidden="true">
                    <span className={s.chamada}>Vamos casar</span>
                    <span className={s.nome}>Talita &amp; Kel</span>
                    <span className={s.frase}>
                      convidam você para a celebração do nosso casamento
                    </span>
                    <span className={s.data}>Sábado · 9 de maio de 2026</span>
                    <div className={s.bloco}>
                      <b>Cerimônia</b>
                      <span>
                        Capela Santa Rita, 16h
                        <br />
                        Rua das Acácias, 240
                      </span>
                    </div>
                    <span className={s.botao}>Confirmar presença</span>
                    <div className={s.bloco}>
                      <b>Lista de presentes</b>
                      <span>Pix ou cartão, a partir de R$ 30</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className={`${s.flutua} ${s.flutuaUm}`} aria-hidden="true">
                <span className={s.selo}>
                  <Icone nome="pix" />
                </span>
                <span>
                  <b>R$ 240,00</b>
                  <i>Presente de Marina · agora</i>
                </span>
              </div>

              <div className={`${s.flutua} ${s.flutuaDois}`} aria-hidden="true">
                <span className={s.selo}>
                  <Icone nome="pessoas" />
                </span>
                <span>
                  <b>118 confirmados</b>
                  <i>de 164 convidados</i>
                </span>
              </div>
            </div>
          </div>

          <div className={s.faixaTipos}>
            {TIPOS_EVENTO.map((tipo) => (
              <span key={tipo} className={pa.chip}>
                <Icone nome={ICONE_DO_TIPO[tipo]} />
                {TIPOS[tipo].rotulo}
              </span>
            ))}
          </div>
        </section>

        {/* --------------------------- como funciona --------------------------- */}
        <section className={s.secao} id="como-funciona">
          <h2 className={s.secaoTitulo}>Cinco perguntas e o convite está no ar.</h2>
          <p className={s.secaoTexto}>
            Nada de editor complicado. Você responde o essencial, vê o convite ao vivo e publica.
          </p>

          <div className={s.passo}>
            <div>
              <h3>Responda cinco perguntas</h3>
              <p>
                Tipo da festa, quem convida, fotos, presentes e o link. Cada passo cabe numa tela —
                dá para parar no meio e voltar depois.
              </p>
              <ul className={s.listaMarca}>
                <li>
                  <Icone nome="check" /> Os campos mudam conforme o tipo da festa
                </li>
                <li>
                  <Icone nome="check" /> A lista de presentes já vem sugerida
                </li>
              </ul>
            </div>
            <div className={s.arte}>
              <div className={s.arteColuna}>
                <div className={pa.stepper} aria-hidden="true">
                  <span className={pa.passo}>
                    <Icone nome="festa" />
                  </span>
                  <span className={`${pa.passo} ${pa.passoFeito}`}>
                    <Icone nome="coracao" />
                  </span>
                  <span className={`${pa.passo} ${pa.passoAtual}`}>
                    <Icone nome="foto" />
                  </span>
                  <span className={pa.passo}>
                    <Icone nome="presente" />
                  </span>
                  <span className={pa.passo}>
                    <Icone nome="link" />
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className={`${s.passo} ${s.passoInvertido}`}>
            <div>
              <h3>Veja o convite enquanto escreve</h3>
              <p>
                A prévia fica do lado, com o tema escolhido. O que o convidado vai ver é exatamente
                o que está na tela — no celular e no computador.
              </p>
              <ul className={s.listaMarca}>
                <li>
                  <Icone nome="check" /> Um tema por tipo de festa, do clássico ao minimalista
                </li>
                <li>
                  <Icone nome="check" /> Suas fotos no topo, no meio e no fim
                </li>
              </ul>
            </div>
            <div className={s.arte}>
              <div className={s.arteMini}>
                <MiniConvite
                  paleta={PALETA_DO_TIPO.casamento}
                  topo="Nosso casamento"
                  nome="Talita & Kel"
                  data="09 · 05 · 2026"
                  script
                />
              </div>
            </div>
          </div>

          <div className={s.passo}>
            <div>
              <h3>O presente vai direto para você</h3>
              <p>
                Você conecta sua conta Mercado Pago uma vez. O convidado paga por Pix ou cartão e o
                valor entra na sua conta, com o recado dele junto.
              </p>
              <ul className={s.listaMarca}>
                <li>
                  <Icone nome="check" /> Pix confirmado em segundos
                </li>
                <li>
                  <Icone nome="check" /> Cartão parcelado para o convidado
                </li>
                <li>
                  <Icone nome="check" /> Você acompanha quem deu o quê
                </li>
              </ul>
            </div>
            <div className={s.arte}>
              <div className={s.arteColuna} aria-hidden="true">
                <div className={pa.presente}>
                  <span className={s.selo}>
                    <Icone nome="pix" />
                  </span>
                  <span className={pa.presenteCorpo}>
                    <span className={pa.presenteNome}>Marina e Caio</span>
                    <span className={pa.presenteValor}>Jantar da lua de mel · Pix</span>
                  </span>
                  <span className={pa.valor}>R$ 240</span>
                </div>
                <div className={pa.presente}>
                  <span className={s.selo}>
                    <Icone nome="cartao" />
                  </span>
                  <span className={pa.presenteCorpo}>
                    <span className={pa.presenteNome}>Tia Lúcia</span>
                    <span className={pa.presenteValor}>Jogo de panelas · 3x</span>
                  </span>
                  <span className={pa.valor}>R$ 390</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ------------------------------ planos ------------------------------ */}
        <section className={`${s.secao} ${s.secaoTopoColado}`} id="planos">
          <h2 className={s.secaoTitulo}>Comece de graça. Pague só a festa que for ao ar.</h2>
          <p className={s.secaoTexto}>
            Dá para montar o convite inteiro e mostrar para quem vai ajudar antes de decidir
            qualquer coisa. Sem mensalidade: você paga por evento.
          </p>

          <div className={s.planos}>
            {planos.map((plano) => (
              <div
                key={plano.chave}
                className={`${s.plano} ${plano.destaque ? s.planoDestaque : ""}`}
              >
                <h3>{plano.nome}</h3>
                {/* Preço sem valor no banco não vira número de exemplo: vira a
                    frase "Preço a definir", como no protótipo aprovado. */}
                <div className={s.preco}>
                  {textoPreco(plano.preco)}
                  <small>{plano.preco === 0 ? "para sempre" : "por evento, sem mensalidade"}</small>
                </div>
                {plano.resumo && <p className={s.planoTexto}>{plano.resumo}</p>}

                <ul className={s.listaMarca}>
                  <li>
                    <Icone nome="check" />{" "}
                    {plano.limites.eventosAtivos === null
                      ? "Festas publicadas sem limite"
                      : plano.limites.eventosAtivos === 1
                        ? "Uma festa publicada por vez"
                        : `${plano.limites.eventosAtivos} festas publicadas por vez`}
                  </li>
                  <li>
                    <Icone nome="check" />{" "}
                    {textoLimite(plano.limites.presentes, "presente na lista", "presentes na lista")}
                  </li>
                  <li>
                    <Icone nome="check" />{" "}
                    {plano.limites.temas === null
                      ? "Todos os temas de convite"
                      : `${plano.limites.temas} tema de convite`}
                  </li>
                  {plano.limites.cotas && (
                    <li>
                      <Icone nome="check" /> Cotas por presente e valor livre
                    </li>
                  )}
                  <li>
                    <Icone nome="check" /> Presentes por Pix e cartão na sua conta
                  </li>
                  {plano.tiposEvento.length > 0 && (
                    <li>
                      <Icone nome="check" />{" "}
                      {plano.tiposEvento.map((t) => TIPOS[t].rotulo).join(", ")}
                    </li>
                  )}
                </ul>

                <Link
                  href="/cadastrar"
                  className={`${pa.botao} ${plano.destaque ? "" : pa.secundario} ${s.planoBotao}`}
                >
                  {plano.preco === 0 ? "Montar sem pagar" : `Criar convite de ${plano.nome.toLowerCase()}`}
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* -------------------------------- FAQ -------------------------------- */}
        <section className={s.secao} id="perguntas">
          <h2 className={s.secaoTitulo}>Perguntas que todo mundo faz.</h2>
          <p className={s.secaoTexto}>
            O que mais dá dúvida antes de montar a festa — respondido sem letrinha miúda.
          </p>

          <div className={s.faq}>
            {PERGUNTAS.map(({ pergunta, resposta }) => (
              <details key={pergunta} className={s.faqItem}>
                <summary>
                  {pergunta}
                  <span className={s.faqSinal} aria-hidden="true">
                    <Icone nome="mais" />
                  </span>
                </summary>
                <p className={s.faqResposta}>{resposta}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <footer className={s.rodape}>
        <div className={s.rodapeInterno}>
          <LogoAzuosConvida tamanho={24} />
          <span className={s.espaco} />
          <span>
            um produto{" "}
            <a href="https://azuosdev.com.br" target="_blank" rel="noopener noreferrer">
              Azuos Dev
            </a>
          </span>
          <span>·</span>
          <Link href="/termos">Termos de uso</Link>
          <Link href="/privacidade">Privacidade</Link>
          <span>·</span>
          <span>Pagamentos por Mercado Pago</span>
        </div>
      </footer>
    </div>
  );
}

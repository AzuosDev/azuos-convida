"use client";
// Assistente de nova festa: um passo por tela, com a trilha no topo e o botão
// que continua sempre fixo embaixo. Cada passo pergunta pouco — o resto o
// anfitrião completa no editor, sem rolagem sem fim.
//
// A festa é criada como rascunho no fim do passo "Quem convida", para que
// fotos e presentes dos passos seguintes já sejam salvos de verdade.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { MiniConvite, PALETA_DO_TEMA, PALETA_DO_TIPO } from "@/components/plataforma/ArteConvite";
import Icone, { type NomeIcone } from "@/components/plataforma/Icone";
import LogoAzuosConvida from "@/components/plataforma/LogoAzuosConvida";
import { mensagemErro, pedirJson } from "@/lib/clienteApi";
import { dataCurta, dataDoFormulario } from "@/lib/formato";
import { formularioVazio } from "@/lib/formularioEvento";
import type {
  ConexaoMpView,
  FormularioEvento,
  FormularioRecebimento,
  PresentePainel,
} from "@/lib/tipos";
import { listaDeTipos, TIPOS, type TipoEvento } from "@/lib/tiposEvento";
import AbaRecebimento from "./AbaRecebimento";
import type { ResumoTema } from "./EditorAparencia";
import EditorPresentes from "./EditorPresentes";
import CampoSlug from "./CampoSlug";
import s from "./painel.module.css";

/* Seis passos, na ordem do protótipo aprovado. Fotos não entram aqui de
   propósito: subir imagem é o que mais trava quem está criando a festa, e o
   editor pede as fotos com calma depois. */
const PASSOS = [
  { chave: "tipo", nome: "A festa", icone: "festa" },
  { chave: "quem", nome: "Quem convida", icone: "coracao" },
  { chave: "convite", nome: "O convite", icone: "envelope" },
  { chave: "presentes", nome: "Presentes", icone: "presente" },
  { chave: "recebimento", nome: "Recebimento", icone: "pix" },
  { chave: "link", nome: "O link", icone: "link" },
] as const satisfies readonly { chave: string; nome: string; icone: NomeIcone }[];

type Passo = (typeof PASSOS)[number]["chave"];

const TITULOS: Record<Passo, string> = {
  tipo: "O que vocês vão comemorar?",
  quem: "Quem assina o convite?",
  convite: "Como o convite vai ser?",
  presentes: "A lista de presentes",
  recebimento: "Onde o presente cai",
  link: "Seu convite mora aqui",
};

const SUBTITULOS: Record<Passo, string> = {
  tipo: "Escolha o tipo. Os campos do convite e as sugestões de presentes se ajustam sozinhos — e dá para mudar depois.",
  quem: "O nome e a data já entram na capa do convite. Se ainda não sabem o dia, podem deixar para depois.",
  convite:
    "Escolha o papel da festa. O convite já fica pronto assim, sem foto nenhuma — as fotos entram depois, no editor.",
  presentes: "Cada presente tem seu valor. Comece pela lista sugerida e mude o que quiser.",
  recebimento: "O Pix cai direto na sua conta, sem taxa da Azuos. O cartão é opcional.",
  link: "Esse é o endereço que vai para o WhatsApp. Pode trocar enquanto o convite for rascunho.",
};

const BOTOES: Record<Passo, string> = {
  tipo: "Continuar",
  quem: "Salvar e continuar",
  convite: "Continuar",
  presentes: "Continuar",
  recebimento: "Continuar",
  link: "Salvar e ir para a publicação",
};

type Props = {
  urlBase: string;
  temas: ResumoTema[];
  /** Temas que o plano da conta libera, na ordem do registro */
  temasLiberados: string[];
  /** Presentes que o plano da conta permite na lista. null = sem limite */
  limitePresentes: number | null;
  recebimentoInicial: FormularioRecebimento;
  mp: { disponivel: boolean; conexao: ConexaoMpView; aviso: string };
};

export default function AssistenteNovoEvento({
  urlBase,
  temas,
  temasLiberados,
  limitePresentes,
  recebimentoInicial,
  mp,
}: Props) {
  const router = useRouter();
  const [passo, setPasso] = useState<Passo>("tipo");
  const [formulario, setFormulario] = useState<FormularioEvento>(formularioVazio("casamento"));
  const [tema, setTema] = useState(temasLiberados[0] ?? "");
  const [slug, setSlug] = useState("");
  const [eventoId, setEventoId] = useState<string | null>(null);
  const [presentes] = useState<PresentePainel[]>([]);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");

  const indice = PASSOS.findIndex((p) => p.chave === passo);
  const definicao = TIPOS[formulario.tipo];
  const nomes = formulario.anfitrioes.filter(Boolean);
  const dataEscolhida = formulario.data ? dataDoFormulario(formulario.data) : null;
  const proximo = PASSOS[indice + 1];

  // O carrossel só anda pelos temas que a conta pode usar: nada de beco sem saída.
  const escolhiveis = temas.filter((x) => temasLiberados.includes(x.slug));
  const bloqueados = temas.filter((x) => !temasLiberados.includes(x.slug));
  const posicaoTema = Math.max(
    0,
    escolhiveis.findIndex((x) => x.slug === tema),
  );
  const temaAtual = escolhiveis[posicaoTema];

  /** Troca o tema e salva no rascunho: a escolha não se perde ao voltar. */
  const girarTema = (passos: number) => {
    if (escolhiveis.length < 2) return;
    const total = escolhiveis.length;
    const novo = escolhiveis[(posicaoTema + passos + total) % total];
    setTema(novo.slug);
    if (eventoId)
      pedirJson(`/api/painel/eventos/${eventoId}`, "PATCH", { tema: novo.slug }).catch(() => {});
  };

  function escolherTipo(tipo: TipoEvento) {
    const novo = formularioVazio(tipo);
    // O tema indicado para o tipo vira a sugestão — se o plano liberar.
    const indicado = escolhiveis.find((x) => x.tiposIndicados.includes(tipo));
    if (indicado) setTema(indicado.slug);
    // Mantém o que já foi digitado ao trocar de tipo.
    setFormulario({
      ...novo,
      anfitrioes: formulario.anfitrioes,
      data: formulario.data,
      localPrincipal: formulario.localPrincipal,
    });
  }

  function mudarNome(posicao: number, texto: string) {
    const lista = [...formulario.anfitrioes];
    while (lista.length <= posicao) lista.push("");
    lista[posicao] = texto;
    setFormulario({ ...formulario, anfitrioes: lista });
  }

  async function tentar(acao: () => Promise<void>) {
    setOcupado(true);
    setErro("");
    try {
      await acao();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  }

  /** Cria (ou atualiza) o rascunho e segue para as fotos. */
  const salvarQuem = () =>
    tentar(async () => {
      if (eventoId) {
        await pedirJson(`/api/painel/eventos/${eventoId}`, "PATCH", {
          tipo: formulario.tipo,
          dados: formulario,
        });
      } else {
        const criado = await pedirJson<{ id: string; slug: string }>(
          "/api/painel/eventos",
          "POST",
          { ...formulario, tema },
        );
        setEventoId(criado.id);
        setSlug(criado.slug);
      }
      setPasso("convite");
    });

  /** Salva o rascunho pronto e leva para a tela de publicação (paga). */
  const publicar = () =>
    tentar(async () => {
      await pedirJson(`/api/painel/eventos/${eventoId}`, "PATCH", {
        tipo: formulario.tipo,
        slug,
        dados: formulario,
      });
      router.push(`/painel/eventos/${eventoId}/publicar`);
    });

  function avancar() {
    if (passo === "tipo") return setPasso("quem");
    if (passo === "quem") return salvarQuem();
    if (passo === "convite") return setPasso("presentes");
    if (passo === "presentes") return setPasso("recebimento");
    if (passo === "recebimento") return setPasso("link");
    return publicar();
  }

  function voltar() {
    if (indice > 0) setPasso(PASSOS[indice - 1].chave);
  }

  return (
    <>
      <div className={s.topoFluxo}>
        <div className={s.linhaMarca}>
          <Link href="/painel" className={s.marca} aria-label="Azuos Convida — minhas festas">
            <LogoAzuosConvida tamanho={26} />
          </Link>
          <span className={s.espaco} />
          <Link href="/painel" className={`${s.botao} ${s.fantasma} ${s.pequeno}`}>
            Minhas festas
          </Link>
        </div>

        <div className={s.stepper} role="group" aria-label="Passos">
          <span
            className={s.trilha}
            style={{ transform: `scaleX(${indice / (PASSOS.length - 1)})` }}
          />
          {PASSOS.map(({ chave, nome, icone }, i) => (
            <button
              key={chave}
              type="button"
              className={`${s.passo} ${i < indice ? s.passoFeito : ""} ${
                i === indice ? s.passoAtual : ""
              }`}
              aria-label={`Passo ${i + 1}: ${nome}`}
              aria-current={i === indice ? "step" : undefined}
              // Só dá para voltar a um passo já visitado.
              disabled={i > indice || (i > 1 && !eventoId)}
              onClick={() => setPasso(chave)}
            >
              <Icone nome={icone} />
            </button>
          ))}
        </div>

        <p className={s.legendaPasso}>
          Passo {indice + 1} de {PASSOS.length} · <b>{PASSOS[indice].nome}</b>
          {proximo ? ` · depois, ${proximo.nome}` : ""}
        </p>
      </div>

      <main className={`${s.folha} ${passo === "tipo" ? s.folhaLarga : ""}`}>
        <div>
          <h1 className={s.titulo}>{TITULOS[passo]}</h1>
          <p className={s.subtitulo}>{SUBTITULOS[passo]}</p>
        </div>

        {erro && <p className={s.erro}>{erro}</p>}

        {passo === "tipo" && (
          <div className={s.grade}>
            {listaDeTipos.map(({ tipo, rotulo, resumo, exemplo }) => (
              <button
                key={tipo}
                type="button"
                className={s.opcao}
                aria-pressed={formulario.tipo === tipo}
                onClick={() => escolherTipo(tipo)}
              >
                <span className={s.opcaoArte}>
                  <MiniConvite
                    paleta={PALETA_DO_TIPO[tipo]}
                    topo={exemplo.topo}
                    nome={exemplo.nome}
                    data={exemplo.data}
                    script={exemplo.script}
                  />
                  <span className={s.selecao}>
                    <Icone nome="check" />
                  </span>
                </span>
                <span className={s.opcaoLegenda}>
                  <span className={s.opcaoNome}>{rotulo}</span>
                  <span className={s.opcaoTexto}>{resumo}</span>
                </span>
              </button>
            ))}
          </div>
        )}

        {passo === "quem" && (
          <>
            <div className={`${s.campo} ${s.campoGrande}`}>
              <label htmlFor="nome-1">{definicao.rotuloAnfitrioes}</label>
              <input
                id="nome-1"
                value={formulario.anfitrioes[0] ?? ""}
                placeholder="Primeiro nome"
                onChange={(e) => mudarNome(0, e.target.value)}
              />
              {definicao.maxAnfitrioes > 1 && (
                <input
                  value={formulario.anfitrioes[1] ?? ""}
                  placeholder="Segundo nome (opcional)"
                  aria-label="Segundo nome"
                  onChange={(e) => mudarNome(1, e.target.value)}
                />
              )}
              <p className={s.ajuda}>{definicao.ajudaAnfitrioes}</p>
            </div>

            <div className={s.duas}>
              <div className={s.campo}>
                <label htmlFor="data-festa">Data e hora</label>
                <input
                  id="data-festa"
                  type="datetime-local"
                  value={formulario.data}
                  onChange={(e) => setFormulario({ ...formulario, data: e.target.value })}
                />
                <p className={s.ajuda}>Horário de Brasília. Pode ficar em branco por enquanto.</p>
              </div>

              <div className={s.campo}>
                <label htmlFor="local-festa">Onde vai ser</label>
                <input
                  id="local-festa"
                  value={formulario.localPrincipal.nome}
                  placeholder="Ex: Capela São José"
                  onChange={(e) =>
                    setFormulario({
                      ...formulario,
                      localPrincipal: { ...formulario.localPrincipal, nome: e.target.value },
                    })
                  }
                />
                <p className={s.ajuda}>O link do mapa e o segundo local entram no editor.</p>
              </div>
            </div>
          </>
        )}

        {passo === "convite" && temaAtual && (
          <>
            <div className={s.palcoTema}>
              <button
                type="button"
                className={`${s.botao} ${s.fantasma} ${s.redondo}`}
                onClick={() => girarTema(-1)}
                disabled={escolhiveis.length < 2}
                aria-label="Tema anterior"
              >
                <Icone nome="esquerda" />
              </button>

              <div className={s.palcoArte}>
                <MiniConvite
                  grande
                  paleta={PALETA_DO_TEMA[temaAtual.slug] ?? "creme"}
                  topo={definicao.rotulo}
                  nome={nomes.join(" e ") || "Sua festa"}
                  data={dataEscolhida ? dataCurta(dataEscolhida) : ""}
                  script={temaAtual.script}
                />
              </div>

              <button
                type="button"
                className={`${s.botao} ${s.fantasma} ${s.redondo}`}
                onClick={() => girarTema(1)}
                disabled={escolhiveis.length < 2}
                aria-label="Próximo tema"
              >
                <Icone nome="direita" />
              </button>
            </div>

            <div className={s.legendaTema}>
              <b>{temaAtual.nome}</b>
              <span>{temaAtual.descricao}</span>
              <span className={s.chip}>
                {posicaoTema + 1} de {escolhiveis.length}
              </span>
            </div>

            {bloqueados.length > 0 && (
              <p className={s.notaRoxa}>
                Mais {bloqueados.length} {bloqueados.length === 1 ? "tema" : "temas"} (
                {bloqueados.map((x) => x.nome).join(", ")}) entram nos planos pagos.
              </p>
            )}
          </>
        )}

        {passo === "presentes" && eventoId && (
          <EditorPresentes
            key={eventoId}
            eventoId={eventoId}
            presentes={presentes}
            tipo={formulario.tipo}
            limite={limitePresentes}
          />
        )}

        {passo === "recebimento" && eventoId && (
          <AbaRecebimento eventoId={eventoId} recebimento={recebimentoInicial} mp={mp} />
        )}

        {passo === "link" && eventoId && (
          <>
            <CampoSlug valor={slug} onChange={setSlug} eventoId={eventoId} urlBase={urlBase} />

            <div className={s.cartao}>
              <div className={s.cartaoNome}>{nomes.join(" e ") || "Sem nomes ainda"}</div>
              <div className={s.cartaoInfo}>
                {definicao.rotulo}
                {dataEscolhida ? ` · ${dataCurta(dataEscolhida)}` : " · sem data"}
                <br />
                {formulario.localPrincipal.nome || "Local a definir"}
                <br />
                {urlBase}/{slug}
              </div>
            </div>

            <p className={s.notaRoxa}>
              Montar o convite é grátis. O próximo passo mostra o <b>plano da sua festa</b> e o Pix
              para colocar o convite no ar — e{" "}
              <b>fotos, textos, locais e confirmação de presença</b> você completa no editor quando
              quiser.
            </p>

            <Link href={`/painel/eventos/${eventoId}`} className={s.textual}>
              Salvar como rascunho e abrir o editor
            </Link>
          </>
        )}
      </main>

      <div className={s.rodapeFluxo}>
        <div className={s.rodapeFluxoInterno}>
          {indice > 0 ? (
            <button type="button" className={`${s.botao} ${s.fantasma}`} onClick={voltar}>
              <Icone nome="esquerda" />
              Voltar
            </button>
          ) : (
            <Link href="/painel" className={`${s.botao} ${s.fantasma}`}>
              <Icone nome="esquerda" />
              Sair
            </Link>
          )}

          <span className={s.espaco} />
          <span className={s.pistaRodape}>
            {passo === "link"
              ? "Nada vai para o ar sem você confirmar."
              : "Dá para mudar tudo isso depois."}
          </span>

          <button type="button" className={s.botao} disabled={ocupado} onClick={avancar}>
            {ocupado ? "Um instante..." : BOTOES[passo]}
            {!ocupado && passo !== "link" && <Icone nome="direita" />}
          </button>
        </div>
      </div>
    </>
  );
}

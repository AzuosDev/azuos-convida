import Link from "next/link";
import { IconeCheck, IconeLocal, IconePresente } from "@/components/Icones";
import { diasAte } from "@/lib/formato";
import type { DefinicaoTema, PropsConvite } from "../tipos";
import { variaveisDoTema } from "./estilo";
import "./fontes";
import Foto from "./Foto";
import FormularioRsvp from "./FormularioRsvp";
import Monograma from "./Monograma";
import Ornamento from "./Ornamento";
import s from "./tema.module.css";

/** O nome dos anfitriões muda de corpo conforme o estilo do tema. */
const CLASSE_NOME = {
  manuscrita: s.nomeManuscrita,
  grande: s.nomeGrande,
  caixa: s.nomeCaixa,
} as const;

export default function Convite({
  evento,
  previa,
  tema,
}: PropsConvite & { tema: DefinicaoTema }) {
  const { grupo1, grupo2 } = evento.familia;
  const temFamilia = Boolean(grupo1 || grupo2);
  const temAbertura = Boolean(evento.versiculo || evento.bencao || temFamilia);
  const [primeiro, segundo] = evento.anfitrioes;
  const caixa = tema.estiloNome === "caixa";
  // No monograma ornamentado as iniciais saem da foto e entram no papel,
  // acima dos nomes — o arranjo do convite impresso.
  const monogramaNoPapel = tema.monograma === "ornamentado";

  // Detalhe que só alguns tipos usam (idade, nome do bebê, curso/instituição)
  const detalhe = [
    evento.idade ? `${evento.idade} anos` : "",
    evento.homenageado,
    evento.instituicao,
  ]
    .filter(Boolean)
    .join(" · ");

  // Sem foto no topo a seção dos nomes vira capa desenhada: é o que impede um
  // convite recém-criado de abrir como três linhas soltas numa página branca.
  const temCapaFoto = Boolean(evento.fotos.topo);
  const dias = evento.data ? diasAte(new Date(evento.data.iso)) : null;

  return (
    <main className={s.convite} style={variaveisDoTema(tema)}>
      {temCapaFoto && (
        <Foto src={evento.fotos.topo} fade="baixo">
          {evento.iniciais && !monogramaNoPapel && (
            <div className={s.monograma}>
              <span className={s.primeira}>{evento.iniciais[0]}</span>
              {evento.iniciais.slice(1)}
            </div>
          )}
        </Foto>
      )}

      {temAbertura && (
        <section className={s.secao}>
          {evento.versiculo && <p className={`${s.caps} ${s.versiculo}`}>{evento.versiculo}</p>}
          {evento.versiculoRef && <p className={s.caps}>{evento.versiculoRef}</p>}

          {evento.bencao && <p className={`${s.caps} ${s.bencao}`}>{evento.bencao}</p>}

          {temFamilia && (
            <div className={`${s.familia} ${s.caps}`}>
              {[grupo1, grupo2].map((grupo, i) =>
                grupo ? (
                  <div key={i}>
                    {grupo.titulo && <div className={s.tituloGrupo}>{grupo.titulo}</div>}
                    {grupo.nomes.map((nome) => (
                      <div key={nome}>{nome}</div>
                    ))}
                  </div>
                ) : (
                  <div key={i} />
                ),
              )}
            </div>
          )}
        </section>
      )}

      <section className={`${s.secao} ${s.secaoNomes} ${temCapaFoto ? "" : s.capa}`}>
        {monogramaNoPapel && evento.iniciais ? (
          <Monograma iniciais={evento.iniciais} />
        ) : (
          !temCapaFoto &&
          evento.iniciais && <span className={s.capaSelo}>{evento.iniciais}</span>
        )}
        <h1 className={`${s.nomes} ${CLASSE_NOME[tema.estiloNome]}`}>
          {segundo ? (
            <>
              {primeiro}
              <span className={s.e}>e</span>
              {segundo}
            </>
          ) : (
            evento.nomesAnfitrioes
          )}
        </h1>
        <p className={`${s.caps} ${s.chamada}`}>{evento.chamada}</p>
        {detalhe && <p className={`${s.caps} ${s.menor}`}>{detalhe}</p>}
      </section>

      {evento.fotos.meio ? (
        <Foto src={evento.fotos.meio} fade="ambos" />
      ) : (
        <Ornamento tipo={tema.ornamento} />
      )}

      {(evento.data || evento.localPrincipal) && (
        <section className={s.secao}>
          {evento.data && (
            <>
              <p className={s.caps}>A realizar-se no dia</p>
              <p className={`${s.data} ${caixa ? s.dataCaixa : ""}`}>{evento.data.exibicao}</p>
              <p className={s.caps}>
                {evento.data.diaSemana}, <span className={s.hora}>{evento.data.hora}</span> horas
              </p>
              {dias !== null && dias >= 0 && (
                <p className={s.contagem}>
                  {dias === 0 ? "é hoje" : dias === 1 ? "falta 1 dia" : `faltam ${dias} dias`}
                </p>
              )}
            </>
          )}
          {evento.localPrincipal && (
            <p className={`${s.caps} ${s.locais}`}>
              {evento.localPrincipal.nome}
              {evento.localSecundario && (
                <>
                  <br />
                  Recepção - {evento.localSecundario.nome}
                </>
              )}
            </p>
          )}
        </section>
      )}

      <section className={s.secao}>
        <p className={`${s.caps} ${s.menor}`}>Clique nos botões abaixo:</p>
        <div className={s.botoes}>
          {evento.localPrincipal?.mapa && (
            <a className={s.botao} href={evento.localPrincipal.mapa} target="_blank" rel="noopener">
              <IconeLocal />
              <span>{evento.localSecundario ? "Localização cerimônia" : "Localização"}</span>
            </a>
          )}
          {evento.localSecundario?.mapa && (
            <a
              className={s.botao}
              href={evento.localSecundario.mapa}
              target="_blank"
              rel="noopener"
            >
              <IconeLocal />
              <span>Localização recepção</span>
            </a>
          )}
          {evento.rsvp.formulario && <FormularioRsvp evento={evento} previa={previa} />}

          {evento.rsvp.whatsapp && evento.rsvpWhatsapp && (
            <a className={s.botao} href={evento.rsvpWhatsapp} target="_blank" rel="noopener">
              <IconeCheck />
              <span>
                {evento.rsvp.formulario ? "Confirmar pelo WhatsApp" : "Confirmação de presença"}
              </span>
            </a>
          )}
          <Link className={`${s.botao} ${s.cheio}`} href={`/${evento.slug}/presentes`}>
            <IconePresente />
            <span>Lista de presentes</span>
          </Link>
        </div>

        {evento.rsvp.encerrado && evento.rsvp.prazo && (
          <p className={`${s.caps} ${s.menor} ${s.avisoRsvp}`}>
            As confirmações de presença foram encerradas em {evento.rsvp.prazo}.
          </p>
        )}
      </section>

      <section className={`${s.secao} ${s.secaoFinal}`}>
        <p className={`${s.caps} ${s.menor}`}>Com carinho,</p>
        <p className={`${s.assinatura} ${caixa ? s.assinaturaCaixa : ""}`}>
          {evento.nomesAnfitrioes}
        </p>
      </section>

      {evento.fotos.final ? (
        <Foto src={evento.fotos.final} fade="cima" />
      ) : (
        <Ornamento tipo={tema.ornamento} fim />
      )}
    </main>
  );
}

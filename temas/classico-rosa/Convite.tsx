import Link from "next/link";
import { IconeCheck, IconeLocal, IconePresente } from "@/components/Icones";
import type { PropsConvite } from "../tipos";
import Foto from "./Foto";
import "./fontes";
import s from "./tema.module.css";

export default function Convite({ evento }: PropsConvite) {
  const { grupo1, grupo2 } = evento.familia;
  const temFamilia = Boolean(grupo1 || grupo2);
  const temAbertura = Boolean(evento.versiculo || evento.bencao || temFamilia);
  const [primeiro, segundo] = evento.anfitrioes;
  // Detalhe que só alguns tipos usam (idade, nome do bebê, curso/instituição)
  const detalhe = [
    evento.idade ? `${evento.idade} anos` : "",
    evento.homenageado,
    evento.instituicao,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <main className={s.convite}>
      <Foto src={evento.fotos.topo} fade="baixo">
        {evento.iniciais && (
          <div className={s.monograma}>
            <span className={s.primeira}>{evento.iniciais[0]}</span>
            {evento.iniciais.slice(1)}
          </div>
        )}
      </Foto>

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
                )
              )}
            </div>
          )}
        </section>
      )}

      <section className={`${s.secao} ${s.secaoNomes}`}>
        <h1 className={s.nomes}>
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

      <Foto src={evento.fotos.meio} fade="ambos" />

      {(evento.data || evento.localPrincipal) && (
        <section className={s.secao}>
          {evento.data && (
            <>
              <p className={s.caps}>A realizar-se no dia</p>
              <p className={s.data}>{evento.data.exibicao}</p>
              <p className={s.caps}>
                {evento.data.diaSemana}, <span className={s.hora}>{evento.data.hora}</span> horas
              </p>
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
            <a className={s.botao} href={evento.localSecundario.mapa} target="_blank" rel="noopener">
              <IconeLocal />
              <span>Localização recepção</span>
            </a>
          )}
          {evento.rsvpWhatsapp && (
            <a className={s.botao} href={evento.rsvpWhatsapp} target="_blank" rel="noopener">
              <IconeCheck />
              <span>Confirmação de presença</span>
            </a>
          )}
          <Link className={s.botao} href={`/${evento.slug}/presentes`}>
            <IconePresente />
            <span>Lista de presentes</span>
          </Link>
        </div>
      </section>

      <section className={`${s.secao} ${s.secaoFinal}`}>
        <p className={`${s.caps} ${s.menor}`}>Com carinho,</p>
        <p className={s.assinatura}>{evento.nomesAnfitrioes}</p>
      </section>

      <Foto src={evento.fotos.final} fade="cima" />
    </main>
  );
}
